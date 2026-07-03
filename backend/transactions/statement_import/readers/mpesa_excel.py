"""M-Pesa Excel statement reader."""
from typing import BinaryIO

import pandas as pd

from ..exceptions import ParseError
from ..inspection.types import InspectionResult
from ..types import RawImportRow
from .base import StatementReader

REQUIRED_HEADER_ALIASES = {'date', 'description'}


class MpesaExcelReader(StatementReader):
    VERSION = '1.0'

    def read(self, file_obj: BinaryIO, *, inspection: InspectionResult) -> list[RawImportRow]:
        del inspection
        file_obj.seek(0)
        try:
            df = pd.read_excel(file_obj, sheet_name=0, engine=None)
        except Exception as exc:
            raise ParseError(f'Could not read Excel file: {exc}') from exc

        if df.empty or df.columns.empty:
            raise ParseError('Invalid Excel format: no headers found.')

        from ..normalizers.mpesa_v1 import HEADER_ALIASES

        column_map = {}
        for col in df.columns:
            key = str(col).strip().lstrip('\ufeff').lower()
            canonical = HEADER_ALIASES.get(key)
            if canonical:
                column_map[col] = canonical

        if not REQUIRED_HEADER_ALIASES.issubset(set(column_map.values())):
            raise ParseError(
                'Invalid Excel format. Expected date and description/details columns.'
            )

        rows: list[RawImportRow] = []
        for row_num, (_, series) in enumerate(df.iterrows(), start=2):
            row_dict = {}
            for original_col, value in series.items():
                if original_col in column_map:
                    row_dict[original_col] = '' if pd.isna(value) else str(value).strip()
                else:
                    row_dict[original_col] = '' if pd.isna(value) else str(value).strip()
            rows.append(RawImportRow(data=row_dict, row_number=row_num))
        return rows
