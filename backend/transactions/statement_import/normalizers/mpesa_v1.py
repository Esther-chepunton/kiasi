"""M-Pesa tabular statement normalizer (V1)."""
import re
from datetime import datetime
from decimal import Decimal

from ...mpesa_types import classify_mpesa_transaction_type
from ..types import NormalizedImportRow, RawImportRow
from .base import StatementNormalizer

CANONICAL_COLUMNS = ['date', 'description', 'withdrawal', 'deposit', 'balance', 'transaction_type']

HEADER_ALIASES = {
    'date': 'date',
    'completion time': 'date',
    'description': 'description',
    'details': 'description',
    'withdrawal': 'withdrawal',
    'withdrawn': 'withdrawal',
    'paid out': 'withdrawal',
    'deposit': 'deposit',
    'paid in': 'deposit',
    'balance': 'balance',
    'transaction type': 'transaction_type',
    'reason type': 'transaction_type',
    'type': 'transaction_type',
}


class MpesaNormalizerV1(StatementNormalizer):
    VERSION = '1.0'

    def normalize(self, raw_rows: list[RawImportRow]) -> tuple[list[NormalizedImportRow], list[str]]:
        normalized: list[NormalizedImportRow] = []
        errors: list[str] = []

        for raw in raw_rows:
            try:
                row = self._normalize_row(raw.data)
                result = self._process_row(row, raw.row_number)
                if result:
                    normalized.append(result)
            except Exception as exc:
                errors.append(f'Row {raw.row_number}: {exc}')

        return normalized, errors

    def _normalize_headers(self, fieldnames) -> dict[str, str]:
        mapping = {}
        for header in fieldnames:
            key = header.strip().lstrip('\ufeff').lower()
            canonical = HEADER_ALIASES.get(key)
            if canonical:
                mapping[header] = canonical
        return mapping

    def _normalize_row(self, row: dict) -> dict:
        header_map = self._normalize_headers(row.keys())
        normalized = {key: '' for key in CANONICAL_COLUMNS}
        for original_header, value in row.items():
            canonical = header_map.get(original_header)
            if canonical and value is not None:
                normalized[canonical] = str(value).strip()
        return normalized

    def _process_row(self, row: dict, row_number: int) -> NormalizedImportRow | None:
        date_str = row.get('date', '').strip()
        description = row.get('description', '').strip()
        withdrawal = row.get('withdrawal', '').strip()
        deposit = row.get('deposit', '').strip()
        type_text = row.get('transaction_type', '').strip()

        if not date_str or not description:
            return None

        transaction_date = self._parse_date(date_str)
        transaction_type, amount = self._resolve_direction(withdrawal, deposit)

        if amount is None:
            return None

        provider_channel = classify_mpesa_transaction_type(type_text, description)
        external_reference = self._extract_reference(description)

        return NormalizedImportRow(
            transaction_date=transaction_date,
            amount=amount,
            transaction_type=transaction_type,
            description=description,
            external_reference=external_reference,
            provider_channel=provider_channel,
            original_row={
                'date': date_str,
                'description': description,
                'amount': str(amount),
                'transaction_type': transaction_type,
            },
            provider='mpesa',
            parser_version=self.VERSION,
            row_number=row_number,
        )

    def _resolve_direction(self, withdrawal: str, deposit: str) -> tuple[str, Decimal | None]:
        has_withdrawal = bool(withdrawal)
        has_deposit = bool(deposit)

        if has_withdrawal and has_deposit:
            return 'unknown', self._parse_amount(withdrawal or deposit)
        if has_withdrawal:
            return 'spending', self._parse_amount(withdrawal)
        if has_deposit:
            return 'income', self._parse_amount(deposit)
        return 'unknown', None

    def _parse_date(self, date_str: str):
        cleaned = date_str.strip()
        for fmt in (
            '%d/%m/%Y',
            '%d-%m-%Y',
            '%Y-%m-%d %H:%M:%S',
            '%Y-%m-%d',
            '%d/%m/%Y %H:%M:%S',
            '%d-%m-%Y %H:%M:%S',
        ):
            try:
                return datetime.strptime(cleaned, fmt).date()
            except ValueError:
                continue
        if ' ' in cleaned:
            date_part = cleaned.split(' ')[0]
            for fmt in ('%d/%m/%Y', '%d-%m-%Y', '%Y-%m-%d'):
                try:
                    return datetime.strptime(date_part, fmt).date()
                except ValueError:
                    continue
        raise ValueError(f'Invalid date format: {date_str}')

    def _parse_amount(self, value: str) -> Decimal:
        try:
            cleaned = value.replace(',', '').replace(' ', '').strip()
            if cleaned.startswith('(') and cleaned.endswith(')'):
                cleaned = cleaned[1:-1]
            amount = Decimal(cleaned)
            if amount < 0:
                amount = abs(amount)
            if amount <= 0:
                raise ValueError(f'Invalid amount: {value}')
            return amount
        except Exception as exc:
            raise ValueError(f'Invalid amount: {value}') from exc

    def _extract_reference(self, description: str) -> str | None:
        match = re.search(r'\b(\d{10})\b', description)
        return match.group(1) if match else None
