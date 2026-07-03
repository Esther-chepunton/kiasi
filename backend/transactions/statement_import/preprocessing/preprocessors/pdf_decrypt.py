"""Decrypt password-protected PDF files in memory."""
import io

import pikepdf

from ...exceptions import InvalidStatementPasswordError, PasswordRequiredError
from ..base import StatementPreprocessor
from ..types import PreprocessContext, PreprocessResult, PreprocessSecrets


class PdfDecryptPreprocessor(StatementPreprocessor):
    name = 'PdfDecryptPreprocessor'
    VERSION = '1.0'

    def applies(self, ctx: PreprocessContext) -> bool:
        caps = ctx.capabilities
        return bool(caps.pdf and caps.encryption_type == 'pdf' and caps.encrypted)

    def process(self, ctx: PreprocessContext, secrets: PreprocessSecrets) -> PreprocessResult:
        if not secrets.password:
            raise PasswordRequiredError(
                password_hint=ctx.metadata.get('password_hint'),
                encryption_type='pdf',
            )

        ctx.stream.seek(0)
        try:
            with pikepdf.open(ctx.stream, password=secrets.password) as pdf:
                decrypted = io.BytesIO()
                pdf.save(decrypted)
        except pikepdf.PasswordError as exc:
            raise InvalidStatementPasswordError() from exc
        except pikepdf.PdfError as exc:
            raise InvalidStatementPasswordError() from exc

        decrypted.seek(0)
        return PreprocessResult(
            stream=decrypted,
            metadata={
                'decrypted': True,
                'encryption_type': 'pdf',
            },
        )
