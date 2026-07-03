"""Decrypt password-protected Microsoft Office files in memory."""
import io

import msoffcrypto
import msoffcrypto.exceptions

from ...exceptions import InvalidStatementPasswordError, PasswordRequiredError
from ..base import StatementPreprocessor
from ..types import PreprocessContext, PreprocessResult, PreprocessSecrets


class OfficeDecryptPreprocessor(StatementPreprocessor):
    name = 'OfficeDecryptPreprocessor'
    VERSION = '1.0'

    def applies(self, ctx: PreprocessContext) -> bool:
        caps = ctx.capabilities
        return bool(caps.encrypted and caps.encryption_type == 'office')

    def process(self, ctx: PreprocessContext, secrets: PreprocessSecrets) -> PreprocessResult:
        if not secrets.password:
            raise PasswordRequiredError(
                password_hint=ctx.metadata.get('password_hint'),
                encryption_type='office',
            )

        ctx.stream.seek(0)
        decrypted = io.BytesIO()

        try:
            office_file = msoffcrypto.OfficeFile(ctx.stream)
            office_file.load_key(password=secrets.password)
            office_file.decrypt(decrypted)
        except msoffcrypto.exceptions.InvalidKeyError as exc:
            raise InvalidStatementPasswordError() from exc
        except msoffcrypto.exceptions.DecryptionError as exc:
            raise InvalidStatementPasswordError() from exc

        decrypted.seek(0)
        return PreprocessResult(
            stream=decrypted,
            metadata={
                'decrypted': True,
                'encryption_type': 'office',
            },
        )
