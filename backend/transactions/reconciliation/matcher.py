"""
Deterministic transaction matching for import reconciliation.
"""
from decimal import Decimal
from django.contrib.auth.models import User

from ..models import Transaction


def find_match(
    user: User,
    *,
    transaction_date,
    amount: Decimal,
    transaction_type: str,
    external_reference: str | None = None,
    mpesa_reference: str | None = None,
) -> Transaction | None:
    """
    Find an existing transaction that matches an import row.

    Match if either:
    1. Same external reference (user-scoped), OR
    2. Same date + same amount + same direction (skipped when direction is unknown)
    """
    ref = external_reference or mpesa_reference
    if ref:
        by_ref = Transaction.objects.filter(
            user=user,
            mpesa_reference=ref,
        ).first()
        if by_ref:
            return by_ref

    if transaction_type == 'unknown':
        return None

    return Transaction.objects.filter(
        user=user,
        date=transaction_date,
        amount=amount,
        transaction_type=transaction_type,
    ).order_by('id').first()
