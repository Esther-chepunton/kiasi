"""Detect Microsoft Office file encryption."""
import msoffcrypto
import msoffcrypto.exceptions

from ..types import StatementCapabilities
from .base import InspectionProbe
from .magic_bytes_probe import OLE_MAGIC


class OfficeEncryptionProbe(InspectionProbe):
    def probe(self, stream, filename: str):
        del filename
        caps = StatementCapabilities()
        warnings: list[str] = []

        if not hasattr(stream, 'seek'):
            return caps, warnings

        stream.seek(0)
        header = stream.read(4)
        stream.seek(0)

        try:
            office_file = msoffcrypto.OfficeFile(stream)
            if office_file.is_encrypted():
                caps.encrypted = True
                caps.requires_password = True
                caps.encryption_type = 'office'
        except msoffcrypto.exceptions.FileFormatError:
            if header.startswith(OLE_MAGIC):
                caps.spreadsheet = True
                caps.container_format = 'ole'
                caps.encrypted = True
                caps.requires_password = True
                caps.encryption_type = 'office'
                warnings.append('Could not inspect Office encryption; password may be required.')
        except Exception:
            pass
        finally:
            stream.seek(0)

        return caps, warnings
