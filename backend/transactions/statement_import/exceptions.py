"""Import pipeline exceptions."""


class ParseError(Exception):
    """Raised when a reader cannot parse file structure."""


class ImportPipelineError(Exception):
    """Raised when the full import pipeline fails."""


class PasswordRequiredError(ImportPipelineError):
    """Raised when an encrypted file needs a password before preprocessing."""

    def __init__(
        self,
        *,
        password_hint: str | None = None,
        encryption_type: str | None = None,
    ):
        from .inspection.types import GENERIC_PASSWORD_HINT

        self.password_hint = password_hint or GENERIC_PASSWORD_HINT
        self.encryption_type = encryption_type
        super().__init__(self.password_hint)


class InvalidStatementPasswordError(ImportPipelineError):
    """Raised when the supplied statement password is incorrect."""

    def __init__(self):
        super().__init__('Incorrect statement password.')


class DuplicateStatementError(ImportPipelineError):
    """Raised when the same statement file was already imported or is in progress."""

    def __init__(self, *, in_progress: bool = False):
        self.in_progress = in_progress
        if in_progress:
            message = 'This statement is already being imported. Please wait for it to finish.'
        else:
            message = 'This statement was already imported.'
        super().__init__(message)
