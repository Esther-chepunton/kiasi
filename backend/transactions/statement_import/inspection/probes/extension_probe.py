"""Infer container format and reader hints from filename extension."""
import os

from ..types import StatementCapabilities
from .base import InspectionProbe

SPREADSHEET_EXTENSIONS = {'.xlsx', '.xlsm', '.xls'}
DELIMITED_EXTENSIONS = {'.csv', '.txt'}
PDF_EXTENSIONS = {'.pdf'}
ARCHIVE_EXTENSIONS = {'.zip'}


class ExtensionProbe(InspectionProbe):
    def probe(self, stream, filename: str):
        del stream
        _, ext = os.path.splitext(filename.lower())
        caps = StatementCapabilities()
        warnings: list[str] = []

        if ext in SPREADSHEET_EXTENSIONS:
            caps.spreadsheet = True
            caps.container_format = 'ooxml' if ext in {'.xlsx', '.xlsm'} else 'ole'
        elif ext in DELIMITED_EXTENSIONS:
            caps.delimited_text = True
            caps.container_format = 'csv' if ext == '.csv' else 'text'
        elif ext in PDF_EXTENSIONS:
            caps.pdf = True
            caps.container_format = 'pdf'
        elif ext in ARCHIVE_EXTENSIONS:
            caps.archive = True
            caps.container_format = 'zip'

        return caps, warnings
