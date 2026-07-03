"""Reader registry and fallback chains."""
import io
import os
from typing import BinaryIO

from .exceptions import ImportPipelineError, ParseError, PasswordRequiredError
from .inspection.types import InspectionResult, MPESA_PASSWORD_HINT
from .readers.mpesa_csv import MpesaCsvReader
from .readers.mpesa_excel import MpesaExcelReader
from .readers.mpesa_pdf import MpesaPdfReader

READER_REGISTRY: dict[str, type] = {
    'MpesaCsvReader': MpesaCsvReader,
    'MpesaExcelReader': MpesaExcelReader,
    'MpesaPdfReader': MpesaPdfReader,
}

FALLBACK_CHAINS: dict[str, list[type]] = {
    '.csv': [MpesaCsvReader, MpesaExcelReader],
    '.txt': [MpesaCsvReader],
    '.xlsx': [MpesaExcelReader, MpesaCsvReader],
    '.xlsm': [MpesaExcelReader, MpesaCsvReader],
    '.xls': [MpesaExcelReader],
    '.pdf': [MpesaPdfReader],
    '': [MpesaCsvReader, MpesaExcelReader],
}

ACCEPTED_EXTENSIONS = {'.csv', '.txt', '.xlsx', '.xlsm', '.xls', '.pdf'}


def get_extension(filename: str) -> str:
    _, ext = os.path.splitext(filename.lower())
    return ext


def get_reader_chain_by_extension(ext: str) -> list[type]:
    return FALLBACK_CHAINS.get(ext, FALLBACK_CHAINS[''])


def buffer_stream(file_obj) -> BinaryIO:
    """Return a rewindable in-memory stream."""
    if hasattr(file_obj, 'read'):
        file_obj.seek(0)
        data = file_obj.read()
        if isinstance(data, str):
            data = data.encode('utf-8')
        return io.BytesIO(data)
    return io.BytesIO(str(file_obj).encode('utf-8'))


class ReaderRegistry:
    """Stage 3: extract raw rows from a clean preprocessed stream."""

    @classmethod
    def read(cls, stream: BinaryIO, inspection: InspectionResult) -> tuple[list, str]:
        reader_errors: list[str] = []
        candidates: list[type] = []

        for name in inspection.reader_candidates:
            reader_cls = READER_REGISTRY.get(name)
            if reader_cls and reader_cls not in candidates:
                candidates.append(reader_cls)

        ext = inspection.detected_extension or ''
        for reader_cls in get_reader_chain_by_extension(ext):
            if reader_cls not in candidates:
                candidates.append(reader_cls)

        for reader_cls in candidates:
            try:
                reader = reader_cls()
                stream.seek(0)
                raw_rows = reader.read(stream, inspection=inspection)
                return raw_rows, reader.reader_name
            except ParseError as exc:
                reader_errors.append(f'{reader_cls.__name__}: {exc}')

        if cls._looks_password_protected(reader_errors):
            raise PasswordRequiredError(
                password_hint=inspection.password_hint or MPESA_PASSWORD_HINT,
                encryption_type='office',
            )

        raise ImportPipelineError(
            reader_errors[-1] if reader_errors else 'Could not parse statement file.'
        )

    @staticmethod
    def _looks_password_protected(reader_errors: list[str]) -> bool:
        combined = ' '.join(reader_errors).lower()
        markers = (
            'password-protected',
            'binary or password',
            'encrypted',
            'could not read excel',
        )
        return any(marker in combined for marker in markers)
