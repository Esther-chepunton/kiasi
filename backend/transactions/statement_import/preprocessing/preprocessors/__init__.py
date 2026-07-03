from .office_decrypt import OfficeDecryptPreprocessor
from .pdf_decrypt import PdfDecryptPreprocessor

DEFAULT_PREPROCESSORS: list[type] = [
    OfficeDecryptPreprocessor,
    PdfDecryptPreprocessor,
]

__all__ = ['OfficeDecryptPreprocessor', 'PdfDecryptPreprocessor', 'DEFAULT_PREPROCESSORS']
