"""Abstract statement normalizer."""
from abc import ABC, abstractmethod

from ..types import NormalizedImportRow, RawImportRow


class StatementNormalizer(ABC):
    """Convert raw rows into canonical import transactions."""

    VERSION = '1.0'

    @abstractmethod
    def normalize(self, raw_rows: list[RawImportRow]) -> tuple[list[NormalizedImportRow], list[str]]:
        """Return normalized rows and per-row error messages."""
