"""Demo account and sample statement."""
import io
from datetime import date, timedelta
from unittest.mock import patch

import pdfplumber
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from transactions.demo import (
    DEMO_USERNAME,
    LEFT_FOR_REVIEW,
    build_sample_rows,
    get_demo_user,
    render_statement_pdf,
)
from transactions.models import Budget, Goal, Transaction
from transactions.statement_import.inspection import FileInspector
from transactions.statement_import.readers.mpesa_pdf import MpesaPdfReader


class SampleStatementTest(TestCase):
    def test_rows_cover_three_months_up_to_today_and_are_unique(self):
        today = date(2026, 11, 25)
        rows = build_sample_rows(today)
        self.assertGreater(len(rows), 150)
        self.assertLessEqual(max(r.when.date() for r in rows), today)
        self.assertGreaterEqual(min(r.when.date() for r in rows), date(2026, 9, 1))
        keys = [(r.when.date(), r.amount, r.direction) for r in rows]
        self.assertEqual(len(keys), len(set(keys)), 'importer would merge exact repeats')

    def test_pdf_is_multi_page_and_reader_gets_every_row(self):
        rows = build_sample_rows(date(2026, 11, 25))
        pdf = render_statement_pdf(rows)
        with pdfplumber.open(io.BytesIO(pdf.getvalue())) as doc:
            self.assertGreater(len(doc.pages), 1)
        inspection = FileInspector.inspect(pdf, 'sample.pdf')
        pdf.seek(0)
        raw = MpesaPdfReader().read(pdf, inspection=inspection)
        self.assertEqual(len(raw), len(rows))

    def test_download_endpoint(self):
        res = APIClient().get('/api/demo/sample-statement/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res['Content-Type'], 'application/pdf')
        self.assertTrue(b''.join(res.streaming_content).startswith(b'%PDF'))


class DemoAccountTest(TestCase):
    def test_demo_login_fills_account_through_import_pipeline(self):
        res = APIClient().post('/api/auth/demo/')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data['access'] and res.data['refresh'])
        user = User.objects.get(username=DEMO_USERNAME)
        self.assertFalse(user.has_usable_password())

        txns = Transaction.objects.filter(user=user)
        self.assertGreater(txns.count(), 150)
        self.assertEqual(txns.filter(source='statement').count(), txns.count())
        self.assertEqual(txns.filter(lifecycle_status='needs_review').count(), LEFT_FOR_REVIEW)
        week_ago = date.today() - timedelta(days=7)
        self.assertFalse(txns.filter(lifecycle_status='needs_review', date__gte=week_ago).exists(),
                         "this week's charts should be fully categorised")
        reviewed_spending = txns.filter(lifecycle_status='reviewed', transaction_type='spending')
        self.assertFalse(reviewed_spending.filter(category__isnull=True).exists())
        self.assertTrue(Budget.objects.filter(user=user).exists())
        self.assertTrue(Goal.objects.filter(user=user).exists())

        # The token works against the normal API.
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(client.get('/api/transactions/summary/').status_code, 200)

    def test_second_login_reuses_data_but_cleared_account_is_refilled(self):
        user = get_demo_user()
        count = Transaction.objects.filter(user=user).count()
        get_demo_user()
        self.assertEqual(Transaction.objects.filter(user=user).count(), count)

        Transaction.objects.filter(user=user).delete()  # a visitor pressed "clear"
        get_demo_user()
        self.assertEqual(Transaction.objects.filter(user=user).count(), count)

    def test_stale_demo_data_is_regenerated(self):
        user = get_demo_user()
        Transaction.objects.filter(user=user).update(date=date.today() - timedelta(days=60))
        get_demo_user()
        latest = Transaction.objects.filter(user=user).order_by('-date').first().date
        self.assertGreaterEqual(latest, date.today() - timedelta(days=7))

    def test_demo_username_cannot_be_registered(self):
        res = APIClient().post('/api/auth/register/', {'username': DEMO_USERNAME, 'password': 'secret123'})
        self.assertEqual(res.status_code, 400)

    def test_demo_cannot_log_in_with_a_password(self):
        get_demo_user()
        res = APIClient().post('/api/token/', {'username': DEMO_USERNAME, 'password': ''})
        self.assertNotEqual(res.status_code, 200)
