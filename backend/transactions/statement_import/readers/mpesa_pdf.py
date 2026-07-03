"""M-Pesa PDF statement reader."""
from typing import BinaryIO

import pdfplumber

from ..exceptions import ParseError
from ..inspection.types import InspectionResult
from ..normalizers.mpesa_v1 import HEADER_ALIASES
from ..types import RawImportRow
from .base import StatementReader

REQUIRED_HEADER_ALIASES = {'date', 'description'}


def _normalize_header(value) -> str:
    return str(value or '').strip().lstrip('\ufeff').lower()


def _score_table_header(header_row: list) -> tuple[int, dict[int, str]]:
    column_map: dict[int, str] = {}
    score = 0
    for index, cell in enumerate(header_row):
        key = _normalize_header(cell)
        canonical = HEADER_ALIASES.get(key)
        if canonical:
            column_map[index] = canonical
            score += 1
    return score, column_map


def _table_has_required_columns(column_map: dict[int, str]) -> bool:
    return REQUIRED_HEADER_ALIASES.issubset(set(column_map.values()))


class MpesaPdfReader(StatementReader):
    VERSION = '1.0'

    def read(self, file_obj: BinaryIO, *, inspection: InspectionResult) -> list[RawImportRow]:
        del inspection
        file_obj.seek(0)

        best_table = None
        best_column_map: dict[int, str] | None = None
        best_score = 0

        try:
            with pdfplumber.open(file_obj) as pdf:
                for page in pdf.pages:
                    for table in page.extract_tables() or []:
                        if not table:
                            continue
                        header_row = table[0]
                        score, column_map = _score_table_header(header_row)
                        if score > best_score and _table_has_required_columns(column_map):
                            best_score = score
                            best_table = table
                            best_column_map = column_map
        except Exception as exc:
            raise ParseError(f'Could not read PDF file: {exc}') from exc

        if not best_table or not best_column_map:
            raise ParseError(
                'Invalid PDF format. Expected a transaction table with date and description columns.'
            )

        rows: list[RawImportRow] = []
        for row_num, table_row in enumerate(best_table[1:], start=2):
            if not table_row or not any(str(cell or '').strip() for cell in table_row):
                continue

            row_dict: dict[str, str] = {}
            for index, cell in enumerate(table_row):
                if index not in best_column_map:
                    continue
                original_header = str(best_table[0][index] or '').strip()
                if not original_header:
                    continue
                row_dict[original_header] = str(cell or '').strip()

            if row_dict:
                rows.append(RawImportRow(data=row_dict, row_number=row_num))

        if not rows:
            raise ParseError('No transaction rows found in PDF statement.')

        return rows
