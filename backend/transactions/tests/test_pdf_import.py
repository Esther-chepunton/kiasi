"""Tests for PDF statement import."""
import io
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from transactions.models import Transaction
from transactions.statement_import.exceptions import InvalidStatementPasswordError, PasswordRequiredError
from transactions.statement_import.inspection import FileInspector
from transactions.statement_import.pipeline import StatementImportPipeline
from transactions.statement_import.preprocessing import PreprocessorChain, PreprocessSecrets
from transactions.statement_import.readers.mpesa_pdf import MpesaPdfReader
from transactions.tests.pdf_fixtures import build_mpesa_table_pdf


class PdfInspectionTest(TestCase):
    def test_encrypted_pdf_detected(self):
        stream = build_mpesa_table_pdf(password='12345678')
        result = FileInspector.inspect(stream, 'statement.pdf')
        self.assertTrue(result.capabilities.pdf)
        self.assertTrue(result.capabilities.encrypted)
        self.assertTrue(result.capabilities.requires_password)
        self.assertEqual(result.capabilities.encryption_type, 'pdf')

    def test_plain_pdf_not_encrypted(self):
        stream = build_mpesa_table_pdf()
        result = FileInspector.inspect(stream, 'statement.pdf')
        self.assertTrue(result.capabilities.pdf)
        self.assertFalse(result.capabilities.encrypted)


class PdfPreprocessorTest(TestCase):
    def test_encrypted_pdf_requires_password(self):
        stream = build_mpesa_table_pdf(password='secret123')
        inspection = FileInspector.inspect(stream, 'statement.pdf')
        stream.seek(0)
        with self.assertRaises(PasswordRequiredError):
            PreprocessorChain.run(stream, inspection, PreprocessSecrets(password=None))

    def test_encrypted_pdf_wrong_password(self):
        stream = build_mpesa_table_pdf(password='secret123')
        inspection = FileInspector.inspect(stream, 'statement.pdf')
        stream.seek(0)
        with self.assertRaises(InvalidStatementPasswordError):
            PreprocessorChain.run(stream, inspection, PreprocessSecrets(password='wrong'))

    def test_encrypted_pdf_decrypts(self):
        stream = build_mpesa_table_pdf(password='secret123')
        inspection = FileInspector.inspect(stream, 'statement.pdf')
        stream.seek(0)
        out, meta = PreprocessorChain.run(
            stream,
            inspection,
            PreprocessSecrets(password='secret123'),
        )
        self.assertIn('PdfDecryptPreprocessor', meta['preprocessors_applied'])
        self.assertTrue(meta['decrypted'])
        self.assertIsNotNone(out.read(4))


class MpesaPdfReaderTest(TestCase):
    def test_reads_table_from_pdf(self):
        stream = build_mpesa_table_pdf()
        inspection = FileInspector.inspect(stream, 'statement.pdf')
        stream.seek(0)
        rows = MpesaPdfReader().read(stream, inspection=inspection)
        self.assertEqual(len(rows), 1)
        self.assertIn('Completion Time', rows[0].data)

    def test_invalid_pdf_raises(self):
        stream = io.BytesIO(b'%PDF-1.4\n% invalid\n')
        inspection = FileInspector.inspect(stream, 'statement.pdf')
        stream.seek(0)
        with patch(
            'transactions.statement_import.readers.mpesa_pdf.pdfplumber.open',
            side_effect=Exception('broken pdf'),
        ):
            with self.assertRaises(Exception):
                MpesaPdfReader().read(stream, inspection=inspection)


class PdfPipelineTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='pdfuser', password='testpass123')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_plain_pdf_import(self):
        file_obj = build_mpesa_table_pdf()
        file_obj.name = 'statement.pdf'
        summary = StatementImportPipeline(self.user).run(file_obj, 'statement.pdf')
        self.assertEqual(summary['outcome'], 'imported')
        self.assertEqual(summary['preprocessing']['reader_used'], 'MpesaPdfReader')
        self.assertEqual(Transaction.objects.filter(user=self.user).count(), 1)

    def test_encrypted_pdf_password_required_via_api(self):
        file_obj = build_mpesa_table_pdf(password='mypassword')
        file_obj.name = 'statement.pdf'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.data['outcome'], 'password_required')
        self.assertTrue(response.data['requires_password'])

    def test_encrypted_pdf_import_with_password(self):
        file_obj = build_mpesa_table_pdf(password='mypassword')
        file_obj.name = 'statement.pdf'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj, 'password': 'mypassword'},
            format='multipart',
        )
        self.assertIn(response.status_code, [200, 201])
        self.assertEqual(response.data['outcome'], 'imported')
        self.assertTrue(response.data['preprocessing']['decrypted'])
        self.assertIn('PdfDecryptPreprocessor', response.data['preprocessing']['preprocessors_applied'])
        self.assertEqual(Transaction.objects.filter(user=self.user).count(), 1)

    def test_mislabeled_pdf_with_xlsx_extension_prompts_for_password(self):
        file_obj = build_mpesa_table_pdf(password='mypassword')
        file_obj.name = 'MPESA_Statement.xlsx'
        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertEqual(response.status_code, 422)
        self.assertTrue(response.data['requires_password'])
