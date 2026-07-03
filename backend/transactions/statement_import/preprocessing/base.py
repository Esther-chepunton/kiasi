"""Base class for statement preprocessors."""
from abc import ABC, abstractmethod

from .types import PreprocessContext, PreprocessResult, PreprocessSecrets


class StatementPreprocessor(ABC):
    """Transform a stream before reading — one isolated concern per implementation."""

    name: str
    VERSION: str = '1.0'

    @abstractmethod
    def applies(self, ctx: PreprocessContext) -> bool:
        """Return True when this preprocessor should run."""

    @abstractmethod
    def process(self, ctx: PreprocessContext, secrets: PreprocessSecrets) -> PreprocessResult:
        """Return a new readable stream and metadata deltas."""
