"""ImportSession helpers."""
from django.contrib.auth.models import User

from ..models import ImportSession


def create_import_session(
    user: User,
    filename: str,
    *,
    provider: str = 'mpesa',
    content_hash: str = '',
) -> ImportSession:
    return ImportSession.objects.create(
        user=user,
        filename=filename,
        provider=provider,
        content_hash=content_hash,
        status='processing',
    )


def complete_import_session(session: ImportSession, summary: dict, *, failed: bool = False) -> ImportSession:
    session.summary = summary
    session.status = 'failed' if failed else 'completed'
    session.save(update_fields=['summary', 'status'])
    return session
