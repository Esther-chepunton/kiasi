"""Internal types for the statement import pipeline."""
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Any


@dataclass
class RawImportRow:
    """Provider-specific row extracted by a reader."""

    data: dict[str, Any]
    row_number: int = 0


@dataclass
class NormalizedImportRow:
    """Canonical shape all normalizers produce before reconciliation."""

    transaction_date: date
    amount: Decimal
    transaction_type: str  # 'spending' | 'income' | 'unknown'
    description: str
    external_reference: str | None
    provider_channel: str | None
    original_row: dict
    provider: str = 'mpesa'
    parser_version: str = '1.0'
    row_number: int = 0
