"""Base class for file inspection probes."""
from abc import ABC, abstractmethod
from typing import BinaryIO

from ..types import InspectionResult, StatementCapabilities


class InspectionProbe(ABC):
    """Partial capability detector."""

    @abstractmethod
    def probe(self, stream: BinaryIO, filename: str) -> tuple[StatementCapabilities, list[str]]:
        """Return capability updates and any warnings."""
