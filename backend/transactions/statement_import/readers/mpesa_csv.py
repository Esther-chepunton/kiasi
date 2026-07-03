"""M-Pesa CSV/TXT statement reader."""
import csv
from io import StringIO
from typing import BinaryIO

from ..exceptions import ParseError
from ..inspection.types import InspectionResult
from ..types import RawImportRow
from .base import StatementReader

REQUIRED_HEADER_ALIASES = {'date', 'description'}


class MpesaCsvReader(StatementReader):
    VERSION = '1.0'

    def read(self, file_obj: BinaryIO, *, inspection: InspectionResult) -> list[RawImportRow]:
        del inspection
        file_obj.seek(0)
        content = file_obj.read()
        if isinstance(content, bytes):
            try:
                content = content.decode('utf-8-sig')
            except UnicodeDecodeError as exc:
                raise ParseError(
                    'File appears to be binary or password-protected — enter your statement password.'
                ) from exc
        else:
            content = str(content)

        content = content.lstrip('\ufeff')
        reader = csv.DictReader(StringIO(content))

        if not reader.fieldnames:
            raise ParseError('Invalid CSV format: no headers found.')

        normalized_headers = self._normalize_headers(reader.fieldnames)
        if not REQUIRED_HEADER_ALIASES.issubset(set(normalized_headers.values())):
            raise ParseError(
                'Invalid CSV format. Expected date and description/details columns.'
            )

        rows: list[RawImportRow] = []
        for row_num, row in enumerate(reader, start=2):
            rows.append(RawImportRow(data=dict(row), row_number=row_num))
        return rows

    def _normalize_headers(self, fieldnames) -> dict[str, str]:
        from ..normalizers.mpesa_v1 import HEADER_ALIASES

        mapping = {}
        for header in fieldnames:
            key = header.strip().lstrip('\ufeff').lower()
            canonical = HEADER_ALIASES.get(key)
            if canonical:
                mapping[header] = canonical
        return mapping
