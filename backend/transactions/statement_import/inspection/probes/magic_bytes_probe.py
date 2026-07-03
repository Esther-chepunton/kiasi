"""Detect container format from file magic bytes."""
from ..types import StatementCapabilities
from .base import InspectionProbe

OLE_MAGIC = b'\xd0\xcf\x11\xe0'
PDF_MAGIC = b'%PDF'
ZIP_MAGIC = b'PK\x03\x04'


class MagicBytesProbe(InspectionProbe):
    """Infer format from header bytes — catches mislabeled attachments (e.g. PDF as .xlsx)."""

    def probe(self, stream, filename: str):
        del filename
        caps = StatementCapabilities()
        warnings: list[str] = []

        if not hasattr(stream, 'seek'):
            return caps, warnings

        stream.seek(0)
        header = stream.read(8)
        stream.seek(0)

        if header.startswith(PDF_MAGIC):
            caps.pdf = True
            caps.container_format = 'pdf'
            warnings.append('File header indicates a PDF document.')
        elif header.startswith(OLE_MAGIC):
            caps.spreadsheet = True
            caps.container_format = 'ole'
        elif header.startswith(ZIP_MAGIC):
            caps.container_format = 'ooxml'

        return caps, warnings
