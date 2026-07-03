"""Tests for duplicate statement detection and import outcomes."""
import io

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from transactions.models import ImportSession
from transactions.statement_import.exceptions import InvalidStatementPasswordError
from transactions.statement_import.pipeline import (
    StatementImportPipeline,
    build_summary_message,
    resolve_outcome,
)
from transactions.tests.test_preprocessing import CSV_CONTENT, build_encrypted_xlsx


class DuplicateStatementTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='dedup', password='testpass123')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_duplicate_completed_statement_rejected(self):
        file_obj = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        file_obj.name = 'statement.csv'

        first = StatementImportPipeline(self.user).run(file_obj, 'statement.csv')
        self.assertEqual(first['outcome'], 'imported')

        file_obj.seek(0)
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.data['outcome'], 'duplicate')
        self.assertIn('already imported', response.data['error'])

    def test_failed_import_can_be_retried(self):
        file_obj = io.BytesIO(b'Foo,Bar\n1,2\n')
        file_obj.name = 'broken.txt'

        with self.assertRaises(Exception):
            StatementImportPipeline(self.user).run(file_obj, 'broken.txt')

        self.assertEqual(
            ImportSession.objects.filter(user=self.user, status='failed').count(),
            1,
        )

        file_obj = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        file_obj.name = 'statement.csv'
        summary = StatementImportPipeline(self.user).run(file_obj, 'statement.csv')
        self.assertEqual(summary['outcome'], 'imported')


class ImportOutcomeTest(TestCase):
    def test_resolve_outcome_imported(self):
        self.assertEqual(
            resolve_outcome({'added': 2, 'matched_existing': 0, 'processed': 2, 'errors': []}),
            'imported',
        )

    def test_resolve_outcome_no_new_rows(self):
        self.assertEqual(
            resolve_outcome({'added': 0, 'matched_existing': 0, 'processed': 3, 'skipped': 3, 'errors': []}),
            'no_new_rows',
        )

    def test_build_summary_message_no_new_rows(self):
        message = build_summary_message({
            'outcome': 'no_new_rows',
            'processed': 5,
            'added': 0,
            'matched_existing': 0,
            'skipped': 5,
            'errors': [],
        })
        self.assertIn('No new transactions', message)
        self.assertIn('5', message)

    def test_reimport_same_rows_returns_no_new_rows(self):
        user = User.objects.create_user(username='noreplay', password='testpass123')
        file_obj = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        file_obj.name = 'statement.csv'

        first = StatementImportPipeline(user).run(file_obj, 'statement.csv')
        self.assertEqual(first['outcome'], 'imported')

        ImportSession.objects.filter(user=user, id=first['session_id']).update(content_hash='')

        file_obj = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        second = StatementImportPipeline(user).run(file_obj, 'statement.csv')
        self.assertEqual(second['outcome'], 'no_new_rows')
        self.assertIn('No new transactions', second['message'])

    def test_wrong_password_then_correct_password_succeeds(self):
        user = User.objects.create_user(username='pwretry', password='testpass123')
        file_obj = build_encrypted_xlsx('mypassword')
        file_obj.name = 'statement.xlsm'

        with self.assertRaises(InvalidStatementPasswordError):
            StatementImportPipeline(user).run(file_obj, 'statement.xlsm', password='wrong')

        self.assertEqual(
            ImportSession.objects.filter(user=user, status='failed').count(),
            1,
        )

        file_obj = build_encrypted_xlsx('mypassword')
        summary = StatementImportPipeline(user).run(file_obj, 'statement.xlsm', password='mypassword')
        self.assertEqual(summary['outcome'], 'imported')

    def test_encrypted_import_includes_outcome(self):
        user = User.objects.create_user(username='outcome', password='testpass123')
        client = APIClient()
        client.force_authenticate(user=user)

        file_obj = build_encrypted_xlsx('mypassword')
        file_obj.name = 'statement.xlsm'
        response = client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj, 'password': 'mypassword'},
            format='multipart',
        )
        self.assertIn(response.status_code, [200, 201])
        self.assertEqual(response.data['outcome'], 'imported')
