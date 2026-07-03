import io
from decimal import Decimal
from datetime import date

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from transactions.models import Transaction, Category, ImportSession
from transactions.reconciliation.matcher import find_match
from transactions.reconciliation.service import ReconciliationService
from transactions.reconciliation.behaviour import is_behaviour_complete, is_expense_review_complete
from transactions.statement_import.normalizers.mpesa_v1 import MpesaNormalizerV1
from transactions.statement_import.pipeline import StatementImportPipeline, build_summary_message
from transactions.statement_import.types import RawImportRow


class LifecycleDefaultsTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', password='testpass123')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_manual_create_defaults_to_reviewed_with_cash(self):
        response = self.client.post('/api/transactions/', {
            'amount': '100.00',
            'transaction_type': 'spending',
            'description': 'Lunch',
            'date': '2026-06-01',
            'spending_type': 'planned',
            'category': Category.objects.create(user=self.user, name='Food').id,
        }, format='json')
        self.assertEqual(response.status_code, 201)
        txn = Transaction.objects.get(id=response.data['id'])
        self.assertEqual(txn.lifecycle_status, 'reviewed')
        self.assertEqual(txn.payment_channel, 'cash')
        self.assertEqual(txn.source, 'manual')


class MatcherTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='matcher', password='testpass123')

    def test_match_by_mpesa_reference(self):
        existing = Transaction.objects.create(
            user=self.user,
            amount=Decimal('500'),
            transaction_type='spending',
            description='Till payment',
            date=date(2026, 6, 1),
            mpesa_reference='1234567890',
            lifecycle_status='reviewed',
            payment_channel='cash',
        )
        match = find_match(
            self.user,
            transaction_date=date(2026, 6, 1),
            amount=Decimal('999'),
            transaction_type='spending',
            external_reference='1234567890',
        )
        self.assertEqual(match.id, existing.id)

    def test_unknown_direction_skips_amount_match(self):
        Transaction.objects.create(
            user=self.user,
            amount=Decimal('200'),
            transaction_type='spending',
            description='Manual lunch',
            date=date(2026, 6, 2),
            lifecycle_status='reviewed',
            payment_channel='cash',
        )
        match = find_match(
            self.user,
            transaction_date=date(2026, 6, 2),
            amount=Decimal('200'),
            transaction_type='unknown',
            external_reference=None,
        )
        self.assertIsNone(match)

    def test_match_by_date_amount_direction(self):
        existing = Transaction.objects.create(
            user=self.user,
            amount=Decimal('200'),
            transaction_type='spending',
            description='Manual lunch',
            date=date(2026, 6, 2),
            lifecycle_status='reviewed',
            payment_channel='cash',
        )
        match = find_match(
            self.user,
            transaction_date=date(2026, 6, 2),
            amount=Decimal('200'),
            transaction_type='spending',
            external_reference=None,
        )
        self.assertEqual(match.id, existing.id)


class BehaviourCompletionTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='behaviour', password='testpass123')
        self.category = Category.objects.create(user=self.user, name='Food')

    def test_expense_requires_category_and_spending_type(self):
        txn = Transaction.objects.create(
            user=self.user,
            amount=Decimal('100'),
            transaction_type='spending',
            description='Lunch',
            date=date(2026, 6, 1),
            category=self.category,
        )
        self.assertFalse(is_expense_review_complete(txn))
        txn.spending_type = 'planned'
        txn.save()
        self.assertTrue(is_expense_review_complete(txn))

    def test_income_requires_source_only(self):
        txn = Transaction.objects.create(
            user=self.user,
            amount=Decimal('500'),
            transaction_type='income',
            description='Salary',
            date=date(2026, 6, 1),
            income_source='salary',
        )
        self.assertTrue(is_behaviour_complete(txn))


class ReconciliationServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='reconcile', password='testpass123')
        self.service = ReconciliationService(self.user)

    def test_create_new_row_when_no_match(self):
        action = self.service.reconcile_row(
            transaction_date=date(2026, 6, 1),
            amount=Decimal('100'),
            transaction_type='spending',
            description='New import',
            external_reference='1111111111',
            provider_channel='send_to_till',
            original_row={'date': '2026-06-01', 'description': 'New import', 'amount': '100'},
        )
        self.assertEqual(action, 'created')
        txn = Transaction.objects.first()
        self.assertEqual(txn.lifecycle_status, 'needs_review')
        self.assertEqual(txn.source, 'statement')
        self.assertEqual(txn.payment_channel, 'mpesa_till')

    def test_enrich_existing_promotes_to_verified(self):
        Transaction.objects.create(
            user=self.user,
            amount=Decimal('200'),
            transaction_type='spending',
            description='Manual lunch',
            date=date(2026, 6, 2),
            lifecycle_status='reviewed',
            payment_channel='cash',
            category=Category.objects.create(user=self.user, name='Food'),
            spending_type='planned',
        )
        action = self.service.reconcile_row(
            transaction_date=date(2026, 6, 2),
            amount=Decimal('200'),
            transaction_type='spending',
            description='MPesa lunch',
            external_reference='2222222222',
            provider_channel='send_to_till',
            original_row={'date': '2026-06-02', 'description': 'MPesa lunch', 'amount': '200'},
        )
        self.assertEqual(action, 'enriched')
        txn = Transaction.objects.first()
        self.assertEqual(txn.lifecycle_status, 'verified')

    def test_reimport_same_ref_skips(self):
        Transaction.objects.create(
            user=self.user,
            amount=Decimal('300'),
            transaction_type='spending',
            description='Till',
            date=date(2026, 6, 3),
            mpesa_reference='3333333333',
            mpesa_transaction_type='send_to_till',
            source='statement',
            lifecycle_status='needs_review',
            payment_channel='mpesa_till',
        )
        action = self.service.reconcile_row(
            transaction_date=date(2026, 6, 3),
            amount=Decimal('300'),
            transaction_type='spending',
            description='Till',
            external_reference='3333333333',
            provider_channel='send_to_till',
            original_row={'date': '2026-06-03', 'description': 'Till', 'amount': '300'},
        )
        self.assertEqual(action, 'skipped')


class NormalizerTest(TestCase):
    def test_unknown_direction_when_both_columns_populated(self):
        normalizer = MpesaNormalizerV1()
        raw_rows = [
            RawImportRow(
                data={
                    'Completion Time': '01/06/2026 10:00:00',
                    'Details': 'Ambiguous payment 1234567890',
                    'Withdrawn': '100.00',
                    'Paid In': '100.00',
                    'Transaction Type': 'Send Money',
                },
                row_number=2,
            ),
        ]
        normalized, errors = normalizer.normalize(raw_rows)
        self.assertEqual(errors, [])
        self.assertEqual(len(normalized), 1)
        self.assertEqual(normalized[0].transaction_type, 'unknown')


class PipelineTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='pipeline', password='testpass123')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_csv_import_creates_session(self):
        csv_content = (
            'Completion Time,Details,Withdrawn,Paid In,Balance,Transaction Type\n'
            '01/06/2026 10:00:00,Send to shop 1234567890,500.00,,1000.00,Send Money\n'
        )
        file_obj = io.BytesIO(csv_content.encode('utf-8'))
        file_obj.name = 'statement.csv'

        pipeline = StatementImportPipeline(self.user)
        summary = pipeline.run(file_obj, 'statement.csv')

        self.assertEqual(summary['added'], 1)
        self.assertTrue(ImportSession.objects.filter(user=self.user).exists())
        self.assertIn('added to your timeline', summary['message'])

    def test_upload_statement_endpoint(self):
        csv_content = (
            'Completion Time,Details,Withdrawn,Paid In,Balance,Transaction Type\n'
            '02/06/2026 10:00:00,Till payment 9876543210,200.00,,800.00,Pay Merchant\n'
        )
        file_obj = io.BytesIO(csv_content.encode('utf-8'))
        file_obj.name = 'statement.csv'

        response = self.client.post(
            '/api/transactions/upload-statement/',
            {'file': file_obj},
            format='multipart',
        )
        self.assertIn(response.status_code, [200, 201])
        self.assertIn('message', response.data)
        self.assertIn('session_id', response.data)

    def test_income_review_promotes_lifecycle(self):
        txn = Transaction.objects.create(
            user=self.user,
            amount=Decimal('1000'),
            transaction_type='income',
            description='Received',
            date=date(2026, 6, 4),
            source='statement',
            lifecycle_status='needs_review',
        )
        response = self.client.patch(
            f'/api/transactions/{txn.id}/',
            {'income_source': 'salary'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        txn.refresh_from_db()
        self.assertEqual(txn.lifecycle_status, 'reviewed')

    def test_expense_review_requires_spending_type(self):
        category = Category.objects.create(user=self.user, name='Food')
        txn = Transaction.objects.create(
            user=self.user,
            amount=Decimal('100'),
            transaction_type='spending',
            description='Lunch',
            date=date(2026, 6, 5),
            source='statement',
            lifecycle_status='needs_review',
        )
        response = self.client.patch(
            f'/api/transactions/{txn.id}/',
            {'category': category.id},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        txn.refresh_from_db()
        self.assertEqual(txn.lifecycle_status, 'needs_review')

        response = self.client.patch(
            f'/api/transactions/{txn.id}/',
            {'spending_type': 'planned'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        txn.refresh_from_db()
        self.assertEqual(txn.lifecycle_status, 'reviewed')


class SummaryMessageTest(TestCase):
    def test_build_summary_message(self):
        message = build_summary_message({
            'processed': 48,
            'added': 42,
            'matched_existing': 3,
            'needs_review': 2,
            'skipped': 1,
            'errors': [],
        })
        self.assertIn('48 transactions processed', message)
        self.assertIn('42 added to your timeline', message)
