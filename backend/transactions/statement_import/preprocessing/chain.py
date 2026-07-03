"""Stage 2: run applicable preprocessors in order."""
from typing import BinaryIO

from ..inspection.types import InspectionResult
from .preprocessors import DEFAULT_PREPROCESSORS
from .types import PreprocessContext, PreprocessSecrets


class PreprocessorChain:
    """Compose preprocessors based on capabilities — not file extension."""

    @classmethod
    def run(
        cls,
        stream: BinaryIO,
        inspection: InspectionResult,
        secrets: PreprocessSecrets,
        *,
        preprocessors=None,
    ) -> tuple[BinaryIO, dict]:
        ctx = PreprocessContext(
            stream=stream,
            filename=inspection.original_filename,
            capabilities=inspection.capabilities,
            metadata={
                'encrypted': inspection.capabilities.encrypted,
                'password_required': inspection.capabilities.requires_password,
                'password_provided': bool(secrets.password),
                'encryption_type': inspection.capabilities.encryption_type,
                'password_hint': inspection.password_hint,
            },
        )

        applied: list[str] = []
        accumulated: dict = {
            'encrypted': ctx.capabilities.encrypted,
            'decrypted': False,
            'password_required': ctx.capabilities.requires_password,
            'password_provided': bool(secrets.password),
            'encryption_type': ctx.capabilities.encryption_type,
            'preprocessors_applied': applied,
            'encoding': None,
            'sheet_selected': None,
            'warnings': list(inspection.warnings),
        }

        for preprocessor_cls in preprocessors or DEFAULT_PREPROCESSORS:
            preprocessor = preprocessor_cls()
            if not preprocessor.applies(ctx):
                continue

            result = preprocessor.process(ctx, secrets)
            ctx.stream = result.stream
            ctx.metadata.update(result.metadata)
            applied.append(preprocessor.name)

            if result.metadata.get('decrypted'):
                accumulated['decrypted'] = True

        accumulated['preprocessors_applied'] = applied
        accumulated['warnings'] = list(inspection.warnings)
        ctx.stream.seek(0)
        return ctx.stream, accumulated
