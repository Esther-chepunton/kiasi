"""Detect PDF encryption."""
import pikepdf

from ..types import StatementCapabilities
from .base import InspectionProbe
from .magic_bytes_probe import PDF_MAGIC


class PdfEncryptionProbe(InspectionProbe):
    def probe(self, stream, filename: str):
        del filename
        caps = StatementCapabilities()
        warnings: list[str] = []

        if not hasattr(stream, 'seek'):
            return caps, warnings

        stream.seek(0)
        header = stream.read(5)
        stream.seek(0)

        if not header.startswith(PDF_MAGIC):
            return caps, warnings

        caps.pdf = True
        caps.container_format = 'pdf'

        try:
            with pikepdf.open(stream) as pdf:
                if pdf.is_encrypted:
                    caps.encrypted = True
                    caps.requires_password = True
                    caps.encryption_type = 'pdf'
        except pikepdf.PasswordError:
            caps.encrypted = True
            caps.requires_password = True
            caps.encryption_type = 'pdf'
        except pikepdf.PdfError:
            warnings.append('Could not fully inspect PDF structure.')
        finally:
            stream.seek(0)

        return caps, warnings
