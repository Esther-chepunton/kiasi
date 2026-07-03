"""Types for the preprocessing stage."""
from dataclasses import dataclass, field
from typing import BinaryIO

from ..inspection.types import StatementCapabilities


@dataclass
class PreprocessSecrets:
    """Ephemeral secrets — never persisted or passed beyond preprocessing."""

    password: str | None = None


@dataclass
class PreprocessContext:
    stream: BinaryIO
    filename: str
    capabilities: StatementCapabilities
    metadata: dict = field(default_factory=dict)


@dataclass
class PreprocessResult:
    stream: BinaryIO
    metadata: dict = field(default_factory=dict)
