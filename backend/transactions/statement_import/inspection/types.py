"""Types for the file inspection stage."""
from dataclasses import dataclass, field


GENERIC_PASSWORD_HINT = (
    'This statement is protected. Enter the password used to open the file.'
)

MPESA_PASSWORD_HINT = (
    'Safaricom protects M-PESA statements with your ID number — use the same '
    'password you use to open the attachment (National ID, Passport, Military ID, '
    'Diplomatic ID, or Alien ID).'
)

PDF_NOT_SUPPORTED_MESSAGE = (
    'This file looks like a password-protected M-PESA PDF. Kiasi imports CSV or '
    'Excel statements only. Open the PDF with your ID number (see the Safaricom '
    'email), then save or export the transactions as .xlsx or .csv before uploading.'
)


@dataclass
class StatementCapabilities:
    encrypted: bool = False
    archive: bool = False
    spreadsheet: bool = False
    delimited_text: bool = False
    pdf: bool = False
    requires_password: bool = False
    encryption_type: str | None = None  # 'office' | 'pdf' | None
    container_format: str | None = None  # 'ooxml' | 'ole' | 'zip' | 'csv' | ...

    def merge(self, other: 'StatementCapabilities') -> 'StatementCapabilities':
        """Merge partial capability updates from probes."""
        return StatementCapabilities(
            encrypted=self.encrypted or other.encrypted,
            archive=self.archive or other.archive,
            spreadsheet=self.spreadsheet or other.spreadsheet,
            delimited_text=self.delimited_text or other.delimited_text,
            pdf=self.pdf or other.pdf,
            requires_password=self.requires_password or other.requires_password,
            encryption_type=other.encryption_type or self.encryption_type,
            container_format=other.container_format or self.container_format,
        )


@dataclass
class InspectionResult:
    capabilities: StatementCapabilities
    original_filename: str
    detected_extension: str | None
    provider_hint: str | None = None
    password_hint: str = GENERIC_PASSWORD_HINT
    password_hint_key: str | None = 'import.password_hint.generic'
    reader_candidates: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
