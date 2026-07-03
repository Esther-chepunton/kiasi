from .base import InspectionProbe
from .extension_probe import ExtensionProbe
from .magic_bytes_probe import MagicBytesProbe
from .office_encryption_probe import OfficeEncryptionProbe
from .pdf_encryption_probe import PdfEncryptionProbe

DEFAULT_PROBES: list[type] = [
    MagicBytesProbe,
    ExtensionProbe,
    OfficeEncryptionProbe,
    PdfEncryptionProbe,
]

__all__ = [
    'InspectionProbe',
    'ExtensionProbe',
    'MagicBytesProbe',
    'OfficeEncryptionProbe',
    'PdfEncryptionProbe',
    'DEFAULT_PROBES',
]
