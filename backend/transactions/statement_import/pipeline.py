"""Statement import pipeline orchestrator."""
import hashlib
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone

from ..models import ImportSession
from ..reconciliation.service import ReconciliationService
from .exceptions import (
    DuplicateStatementError,
    ImportPipelineError,
    InvalidStatementPasswordError,
    PasswordRequiredError,
)
from .inspection import FileInspector
from .inspection.types import MPESA_PASSWORD_HINT
from .normalizers.mpesa_v1 import MpesaNormalizerV1
from .preprocessing import PreprocessorChain, PreprocessSecrets
from .registry import ACCEPTED_EXTENSIONS, ReaderRegistry, buffer_stream, get_extension
from .sessions import complete_import_session, create_import_session


def compute_content_hash(stream) -> str:
    stream.seek(0)
    return hashlib.sha256(stream.read()).hexdigest()


def check_duplicate_statement(user: User, content_hash: str) -> None:
    if not content_hash:
        return

    processing_qs = ImportSession.objects.filter(
        user=user,
        content_hash=content_hash,
        status='processing',
    )
    if processing_qs.exists():
        recent_cutoff = timezone.now() - timedelta(seconds=120)
        if processing_qs.filter(uploaded_at__gte=recent_cutoff).exists():
            raise DuplicateStatementError(in_progress=True)
        processing_qs.update(
            status='failed',
            summary={'errors': ['Import interrupted — please try again.']},
        )

    if ImportSession.objects.filter(
        user=user,
        content_hash=content_hash,
        status='completed',
    ).exists():
        raise DuplicateStatementError(in_progress=False)


def resolve_outcome(summary: dict) -> str:
    if summary.get('added', 0) > 0 or summary.get('matched_existing', 0) > 0:
        return 'imported'
    if summary.get('processed', 0) > 0 and summary.get('skipped', 0) == summary.get('processed', 0):
        return 'no_new_rows'
    if summary.get('errors'):
        return 'failed'
    return 'imported'


def build_summary_message(summary: dict) -> str:
    outcome = summary.get('outcome')
    if outcome == 'no_new_rows':
        processed = summary.get('processed', 0)
        if processed:
            return (
                f'No new transactions — all {processed} rows from this statement '
                'were already in your timeline.'
            )
        return 'No new transactions — this statement was already in your timeline.'

    parts = [f"{summary['processed']} transactions processed."]
    if summary.get('added', 0):
        parts.append(f"{summary['added']} added to your timeline.")
    if summary.get('matched_existing', 0):
        parts.append(
            f"{summary['matched_existing']} matched transactions you had already logged."
        )
    if summary.get('needs_review', 0):
        parts.append(f"{summary['needs_review']} still need review.")
    if summary.get('skipped', 0):
        parts.append(f"{summary['skipped']} skipped.")
    if summary.get('errors'):
        parts.append(f"{len(summary['errors'])} errors.")
    return ' '.join(parts)


def build_preprocessing_summary(
    preprocess_meta: dict,
    *,
    reader_used: str | None,
    provider_detected: str | None,
) -> dict:
    return {
        'encrypted': preprocess_meta.get('encrypted', False),
        'decrypted': preprocess_meta.get('decrypted', False),
        'password_required': preprocess_meta.get('password_required', False),
        'password_provided': preprocess_meta.get('password_provided', False),
        'encryption_type': preprocess_meta.get('encryption_type'),
        'preprocessors_applied': preprocess_meta.get('preprocessors_applied', []),
        'encoding': preprocess_meta.get('encoding'),
        'sheet_selected': preprocess_meta.get('sheet_selected'),
        'reader_used': reader_used,
        'provider_detected': provider_detected,
        'warnings': preprocess_meta.get('warnings', []),
    }


class StatementImportPipeline:
    """Inspection → Preprocessing → Reading → Normalization → Reconciliation."""

    NORMALIZER = MpesaNormalizerV1

    def __init__(self, user: User):
        self.user = user

    def run(self, file_obj, filename: str, *, password: str | None = None) -> dict:
        ext = get_extension(filename)
        if ext and ext not in ACCEPTED_EXTENSIONS:
            raise ImportPipelineError(
                f'Unsupported file type. Accepted: {", ".join(sorted(ACCEPTED_EXTENSIONS))}'
            )

        stream = buffer_stream(file_obj)
        content_hash = compute_content_hash(stream)
        check_duplicate_statement(self.user, content_hash)

        session = create_import_session(self.user, filename, content_hash=content_hash)
        stream.seek(0)
        inspection = None

        try:
            # Stage 1: Inspection
            inspection = FileInspector.inspect(stream, filename)

            if inspection.capabilities.requires_password and not password:
                preprocessing = build_preprocessing_summary(
                    {
                        'encrypted': True,
                        'password_required': True,
                        'password_provided': False,
                        'encryption_type': inspection.capabilities.encryption_type,
                        'preprocessors_applied': [],
                        'warnings': inspection.warnings,
                    },
                    reader_used=None,
                    provider_detected=inspection.provider_hint,
                )
                complete_import_session(
                    session,
                    {'preprocessing': preprocessing, 'errors': ['Password required']},
                    failed=True,
                )
                raise PasswordRequiredError(
                    password_hint=inspection.password_hint,
                    encryption_type=inspection.capabilities.encryption_type,
                )

            # Stage 2: Preprocessing
            secrets = PreprocessSecrets(password=password)
            try:
                clean_stream, preprocess_meta = PreprocessorChain.run(
                    stream,
                    inspection,
                    secrets,
                )
            finally:
                secrets = PreprocessSecrets(password=None)

            # Stage 3: Reading
            raw_rows, reader_used = ReaderRegistry.read(clean_stream, inspection)

            # Stage 4: Normalization
            normalizer = self.NORMALIZER()
            normalized_rows, normalize_errors = normalizer.normalize(raw_rows)

            # Stage 5: Reconciliation
            service = ReconciliationService(self.user, import_session=session)
            processed = 0
            for row in normalized_rows:
                service.reconcile_normalized_row(row, reader_version=reader_used or '')
                processed += 1

            all_errors = normalize_errors + service.row_errors
            summary = service.get_summary(all_errors)
            summary['processed'] = processed
            summary['added'] = summary['created']
            summary['matched_existing'] = summary['enriched']
            summary['session_id'] = session.id
            summary['content_hash'] = content_hash
            summary['normalizer'] = normalizer.__class__.__name__
            summary['preprocessing'] = build_preprocessing_summary(
                preprocess_meta,
                reader_used=reader_used,
                provider_detected=inspection.provider_hint,
            )
            summary['outcome'] = resolve_outcome(summary)
            summary['message'] = build_summary_message(summary)

            complete_import_session(
                session,
                summary,
                failed=summary['outcome'] == 'failed',
            )
            return summary

        except PasswordRequiredError:
            raise
        except InvalidStatementPasswordError:
            complete_import_session(
                session,
                {'errors': ['Incorrect statement password.']},
                failed=True,
            )
            raise
        except DuplicateStatementError:
            raise
        except ImportPipelineError as exc:
            complete_import_session(session, {'errors': [str(exc)]}, failed=True)
            raise
        except UnicodeDecodeError as exc:
            complete_import_session(session, {'errors': [str(exc)]}, failed=True)
            raise PasswordRequiredError(
                password_hint=(inspection.password_hint if inspection else MPESA_PASSWORD_HINT),
                encryption_type='office',
            ) from exc
        except Exception as exc:
            message = str(exc)
            if 'codec' in message and 'decode' in message:
                complete_import_session(session, {'errors': [message]}, failed=True)
                raise PasswordRequiredError(
                    password_hint=(inspection.password_hint if inspection else MPESA_PASSWORD_HINT),
                    encryption_type='office',
                ) from exc
            complete_import_session(session, {'errors': [message]}, failed=True)
            raise ImportPipelineError(message) from exc
