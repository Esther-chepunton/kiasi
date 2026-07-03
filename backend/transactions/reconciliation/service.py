"""
Import reconciliation: enrich existing rows or create new ones.
"""
import uuid
from decimal import Decimal

from django.contrib.auth.models import User

from ..models import ImportSession, Transaction
from .behaviour import is_behaviour_complete
from .matcher import find_match

PARSER_VERSION = '1.0'
IMPORT_SOURCES = {'mpesa_csv', 'statement'}


def provider_channel_to_payment_channel(provider_channel: str | None) -> str | None:
    if not provider_channel:
        return None
    return Transaction.MPESA_TYPE_TO_PAYMENT_CHANNEL.get(provider_channel)


class ReconciliationService:
    """Reconcile a parsed import row against the user's timeline."""

    def __init__(self, user: User, import_session: ImportSession | None = None):
        self.user = user
        self.import_session = import_session
        self.batch_id = str(uuid.uuid4())
        self.created_count = 0
        self.enriched_count = 0
        self.skipped_count = 0
        self.needs_review_count = 0
        self.row_errors: list[str] = []

    def reconcile_normalized_row(self, row, *, reader_version: str = '') -> str:
        """Reconcile one NormalizedImportRow."""
        return self.reconcile_row(
            transaction_date=row.transaction_date,
            amount=row.amount,
            transaction_type=row.transaction_type,
            description=row.description,
            external_reference=row.external_reference,
            provider_channel=row.provider_channel,
            original_row=row.original_row,
            provider=row.provider,
            parser_version=row.parser_version,
            reader_version=reader_version,
            row_number=row.row_number,
        )

    def reconcile_row(
        self,
        *,
        transaction_date,
        amount: Decimal,
        transaction_type: str,
        description: str,
        external_reference: str | None,
        provider_channel: str | None = None,
        mpesa_reference: str | None = None,
        mpesa_transaction_type: str | None = None,
        original_row: dict,
        provider: str = 'mpesa',
        parser_version: str = PARSER_VERSION,
        reader_version: str = '',
        row_number: int = 0,
    ) -> str:
        """
        Reconcile one import row. Returns action: 'created', 'enriched', or 'skipped'.
        """
        ref = external_reference or mpesa_reference
        channel = provider_channel or mpesa_transaction_type

        existing = find_match(
            self.user,
            transaction_date=transaction_date,
            amount=amount,
            transaction_type=transaction_type,
            external_reference=ref,
        )

        payment_channel = provider_channel_to_payment_channel(channel)
        metadata = {
            'batch_id': self.batch_id,
            'parser_version': parser_version,
            'reader_version': reader_version,
            'provider': provider,
            'original_import_row': original_row,
        }
        if self.import_session_id:
            metadata['import_session_id'] = self.import_session_id

        if existing:
            return self._enrich_existing(
                existing,
                external_reference=ref,
                provider_channel=channel,
                payment_channel=payment_channel,
                metadata=metadata,
            )

        Transaction.objects.create(
            user=self.user,
            category=None,
            amount=amount,
            transaction_type=transaction_type,
            description=description,
            date=transaction_date,
            notes='Imported from statement',
            mpesa_reference=ref,
            mpesa_transaction_type=channel,
            payment_channel=payment_channel,
            source='statement',
            lifecycle_status='needs_review',
            import_metadata=metadata,
            import_session=self.import_session,
        )
        self.created_count += 1
        self.needs_review_count += 1
        return 'created'

    @property
    def import_session_id(self) -> int | None:
        return self.import_session.id if self.import_session else None

    def _enrich_existing(
        self,
        existing: Transaction,
        *,
        external_reference: str | None,
        provider_channel: str | None,
        payment_channel: str | None,
        metadata: dict,
    ) -> str:
        """Enrich an existing transaction in place."""
        already_imported = (
            external_reference
            and existing.mpesa_reference == external_reference
            and existing.source in IMPORT_SOURCES
        )
        if already_imported:
            self.skipped_count += 1
            return 'skipped'

        update_fields = ['import_metadata', 'updated_at']

        merged_metadata = {**(existing.import_metadata or {}), **metadata}
        existing.import_metadata = merged_metadata

        if external_reference and not existing.mpesa_reference:
            existing.mpesa_reference = external_reference
            update_fields.append('mpesa_reference')

        if provider_channel and not existing.mpesa_transaction_type:
            existing.mpesa_transaction_type = provider_channel
            update_fields.append('mpesa_transaction_type')

        if payment_channel and not existing.payment_channel:
            existing.payment_channel = payment_channel
            update_fields.append('payment_channel')

        if self.import_session and not existing.import_session_id:
            existing.import_session = self.import_session
            update_fields.append('import_session')

        if is_behaviour_complete(existing):
            existing.lifecycle_status = 'verified' if existing.source == 'manual' else 'reviewed'
        elif existing.lifecycle_status != 'verified':
            existing.lifecycle_status = 'needs_review'

        update_fields.append('lifecycle_status')
        existing.save(update_fields=list(set(update_fields)))
        self.enriched_count += 1
        return 'enriched'

    def get_summary(self, errors: list) -> dict:
        return {
            'created': self.created_count,
            'enriched': self.enriched_count,
            'skipped': self.skipped_count,
            'needs_review': self.needs_review_count,
            'errors': errors,
            'success': len(errors) == 0,
        }
