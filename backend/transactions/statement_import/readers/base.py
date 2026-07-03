"""Abstract statement reader."""
from abc import ABC, abstractmethod
from typing import BinaryIO

from ..inspection.types import InspectionResult
from ..types import RawImportRow


class StatementReader(ABC):
    """Extract raw rows from a clean, preprocessed file stream."""

    VERSION = '1.0'

    @abstractmethod
    def read(self, file_obj: BinaryIO, *, inspection: InspectionResult) -> list[RawImportRow]:
        """Read file and return provider-specific raw rows."""

    @property
    def reader_name(self) -> str:
        return self.__class__.__name__
