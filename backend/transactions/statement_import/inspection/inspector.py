"""Stage 1: inspect uploaded file and produce capabilities."""
import os
from typing import BinaryIO

from ..registry import get_reader_chain_by_extension
from .probes import DEFAULT_PROBES
from .types import InspectionResult, MPESA_PASSWORD_HINT, StatementCapabilities


class FileInspector:
    """Run registered probes and build an InspectionResult."""

    @classmethod
    def inspect(
        cls,
        stream: BinaryIO,
        filename: str,
        *,
        probes=None,
    ) -> InspectionResult:
        capabilities = StatementCapabilities()
        warnings: list[str] = []

        for probe_cls in probes or DEFAULT_PROBES:
            probe = probe_cls()
            partial, probe_warnings = probe.probe(stream, filename)
            capabilities = capabilities.merge(partial)
            warnings.extend(probe_warnings)

        _, ext = os.path.splitext(filename.lower())
        reader_classes = get_reader_chain_by_extension(ext if ext else '')
        reader_candidates = [reader_cls.__name__ for reader_cls in reader_classes]

        return InspectionResult(
            capabilities=capabilities,
            original_filename=filename,
            detected_extension=ext or None,
            provider_hint='mpesa',
            password_hint=MPESA_PASSWORD_HINT,
            reader_candidates=reader_candidates,
            warnings=warnings,
        )
