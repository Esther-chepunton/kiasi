"""Behavioural review completion helpers."""
from ..models import Transaction


def is_expense_review_complete(txn: Transaction) -> bool:
    return bool(txn.category_id and txn.spending_type)


def is_income_review_complete(txn: Transaction) -> bool:
    return bool(txn.income_source)


def is_behaviour_complete(txn: Transaction) -> bool:
    if txn.transaction_type == 'unknown':
        return False
    if txn.transaction_type == 'income':
        return is_income_review_complete(txn)
    return is_expense_review_complete(txn)
