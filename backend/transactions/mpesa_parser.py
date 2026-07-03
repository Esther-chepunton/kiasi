"""
M-Pesa CSV parser for Kiasi — thin wrapper around StatementImportPipeline.
"""
from django.contrib.auth.models import User

from .statement_import.pipeline import StatementImportPipeline


class MPesaCSVParser:
    """Backward-compatible wrapper for statement import."""

    def __init__(self, user: User):
        self.user = user
        self.errors = []
        self.service = None
        self._summary = {}

    def parse_file(self, csv_file):
        pipeline = StatementImportPipeline(self.user)
        try:
            filename = getattr(csv_file, 'name', 'statement.csv')
            self._summary = pipeline.run(csv_file, filename)
            self.errors = self._summary.get('errors', [])
            return (
                self._summary.get('created', 0) > 0
                or self._summary.get('enriched', 0) > 0
                or len(self.errors) == 0
            )
        except Exception as exc:
            self.errors.append(str(exc))
            return False

    def get_summary(self):
        if self._summary:
            return self._summary
        return {
            'created': 0,
            'enriched': 0,
            'skipped': 0,
            'needs_review': 0,
            'errors': self.errors,
            'success': len(self.errors) == 0,
        }
