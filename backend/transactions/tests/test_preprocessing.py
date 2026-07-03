"""Tests for statement import inspection and preprocessing."""
import io
from decimal import Decimal
from datetime import date

import msoffcrypto
import openpyxl
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from transactions.models import ImportSession, Transaction
from transactions.statement_import.exceptions import (
    InvalidStatementPasswordError,
    PasswordRequiredError,
)
from transactions.statement_import.inspection import FileInspector
from transactions.statement_import.pipeline import StatementImportPipeline
from transactions.statement_import.preprocessing import PreprocessorChain, PreprocessSecrets
from transactions.tests.pdf_fixtures import build_mpesa_table_pdf


CSV_CONTENT = (
    'Completion Time,Details,Withdrawn,Paid In,Balance,Transaction Type\n'
    '01/06/2026 10:00:00,Send to shop 1234567890,500.00,,1000.00,Send Money\n'
)


def build_plain_xlsx() -> io.BytesIO:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(['Completion Time', 'Details', 'Withdrawn', 'Paid In', 'Balance', 'Transaction Type'])
    ws.append(['02/06/2026 10:00:00', 'Till payment 9876543210', 200, '', 800, 'Pay Merchant'])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


def build_encrypted_xlsx(password: str = 'testpass123') -> io.BytesIO:
    plain = build_plain_xlsx()
    encrypted = io.BytesIO()
    office = msoffcrypto.OfficeFile(plain)
    office.encrypt(password, encrypted)
    encrypted.seek(0)
    return encrypted


class InspectionTest(TestCase):
    def test_plain_csv_not_encrypted(self):
        stream = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        result = FileInspector.inspect(stream, 'statement.csv')
        self.assertFalse(result.capabilities.encrypted)
        self.assertFalse(result.capabilities.requires_password)
        self.assertTrue(result.capabilities.delimited_text)
        self.assertIn('MpesaCsvReader', result.reader_candidates)

    def test_encrypted_xlsx_detected(self):
        stream = build_encrypted_xlsx()
        result = FileInspector.inspect(stream, 'statement.xlsm')
        self.assertTrue(result.capabilities.encrypted)
        self.assertTrue(result.capabilities.requires_password)
        self.assertEqual(result.capabilities.encryption_type, 'office')

    def test_pdf_detected_even_with_xlsx_extension(self):
        stream = build_mpesa_table_pdf(password='testpass')
        result = FileInspector.inspect(stream, 'statement.xlsx')
        self.assertTrue(result.capabilities.pdf)
        self.assertTrue(result.capabilities.encrypted)
        self.assertIn('ID number', result.password_hint)


class PreprocessorChainTest(TestCase):
    def test_plain_csv_runs_zero_preprocessors(self):
        stream = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        inspection = FileInspector.inspect(stream, 'statement.csv')
        stream.seek(0)
        secrets = PreprocessSecrets(password=None)
        out, meta = PreprocessorChain.run(stream, inspection, secrets)
        self.assertEqual(meta['preprocessors_applied'], [])
        self.assertFalse(meta['decrypted'])
        content = out.read().decode('utf-8')
        self.assertIn('Completion Time', content)

    def test_encrypted_without_password_raises(self):
        stream = build_encrypted_xlsx()
        inspection = FileInspector.inspect(stream, 'statement.xlsm')
        stream.seek(0)
        with self.assertRaises(PasswordRequiredError):
            PreprocessorChain.run(stream, inspection, PreprocessSecrets(password=None))

    def test_encrypted_wrong_password_raises(self):
        stream = build_encrypted_xlsx('correct')
        inspection = FileInspector.inspect(stream, 'statement.xlsm')
        stream.seek(0)
        with self.assertRaises(InvalidStatementPasswordError):
            PreprocessorChain.run(stream, inspection, PreprocessSecrets(password='wrong'))

    def test_encrypted_correct_password_decrypts(self):
        stream = build_encrypted_xlsx('secret123')
        inspection = FileInspector.inspect(stream, 'statement.xlsm')
        stream.seek(0)
        out, meta = PreprocessorChain.run(
            stream,
            inspection,
            PreprocessSecrets(password='secret123'),
        )
        self.assertIn('OfficeDecryptPreprocessor', meta['preprocessors_applied'])
        self.assertTrue(meta['decrypted'])
        self.assertIsNotNone(out.read(4))


class PipelinePreprocessingTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='preprocess', password='testpass123')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_plain_csv_includes_preprocessing_metadata(self):
        file_obj = io.BytesIO(CSV_CONTENT.encode('utf-8'))
        file_obj.name = 'statement.csv'
        summary = StatementImportPipeline(self.user).run(file_obj, 'statement.csv')
        self.assertIn('preprocessing', summary)
        self.assertEqual(summary['preprocessing']['preprocessors_applied'], [])
        self.assertFalse(summary['preprocessing']['encrypted'])
        self.assertEqual(summary['preprocessing']['reader_used'], 'MpesaCsvReader')

    def test_encrypted_missing_password_via_api(self):
        file_obj = build_encrypted_xlsx()
        file_obj.name = 'statement.xlsm'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertTrue(response.data['requires_password'])
        self.assertIn('ID number', response.data['password_hint'])

    def test_pdf_statement_requires_password(self):
        file_obj = build_mpesa_table_pdf(password='testpass')
        file_obj.name = 'MPESA_Statement.pdf'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.data['outcome'], 'password_required')
        self.assertTrue(response.data['requires_password'])

    def test_binary_spreadsheet_prompts_for_password(self):
        file_obj = io.BytesIO(bytes(range(256)))
        file_obj.name = 'statement.xlsx'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertTrue(response.data['requires_password'])

    def test_encrypted_wrong_password_via_api(self):
        file_obj = build_encrypted_xlsx('right')
        file_obj.name = 'statement.xlsm'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj, 'password': 'wrong'},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertTrue(response.data['requires_password'])
        self.assertIn('Incorrect', response.data['error'])

    def test_encrypted_import_with_password(self):
        file_obj = build_encrypted_xlsx('mypassword')
        file_obj.name = 'statement.xlsm'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj, 'password': 'mypassword'},
            format='multipart',
        )
        self.assertIn(response.status_code, [200, 201])
        self.assertIn('preprocessing', response.data)
        self.assertTrue(response.data['preprocessing']['decrypted'])
        self.assertIn('OfficeDecryptPreprocessor', response.data['preprocessing']['preprocessors_applied'])
        self.assertEqual(Transaction.objects.filter(user=self.user).count(), 1)

        session = ImportSession.objects.get(id=response.data['session_id'])
        self.assertTrue(session.summary['preprocessing']['decrypted'])
        self.assertTrue(session.summary['preprocessing']['password_provided'])
        self.assertNotIn('mypassword', str(session.summary))

    def test_pipeline_password_required_raises(self):
        file_obj = build_encrypted_xlsx()
        with self.assertRaises(PasswordRequiredError):
            StatementImportPipeline(self.user).run(file_obj, 'statement.xlsm')
