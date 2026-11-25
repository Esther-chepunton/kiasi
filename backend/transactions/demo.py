"""
Demo data: a made-up M-Pesa statement and a shared demo account.

Portfolio visitors won't upload their real statements, so Kiasi can generate a
fictional one (dates relative to today, so it never goes stale). The demo account is
filled by running that statement through the normal StatementImportPipeline, then
categorising most rows the way a user would in the review sheets. A few rows are left
in "needs review" so visitors can try the review flow themselves.

Every name, number and amount here is invented.
"""
import io
import random
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.db import transaction as db_transaction
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .models import Budget, Category, Goal, Transaction

DEMO_USERNAME = 'kiasi-demo'
SAMPLE_FILENAME = 'kiasi-sample-mpesa-statement.pdf'
STATEMENT_HEADERS = ['Completion Time', 'Details', 'Withdrawn', 'Paid In', 'Balance', 'Transaction Type']
DEMO_MONTHS = 3
LEFT_FOR_REVIEW = 6  # newest imported rows the visitor reviews themselves
STALE_AFTER_DAYS = 7  # reseed when the demo data is older than this


@dataclass
class StatementRow:
    when: datetime
    details: str
    amount: Decimal
    direction: str  # 'out' or 'in'
    type_label: str
    category: str | None  # what a user would file it under; None for income


# Recurring outgoings: (day of month, details, amount, type label, category)
MONTHLY = [
    (1, 'Pay Bill to 400200 - SUNRISE APARTMENTS Acc. HSE B4', 18500, 'Pay Bill', 'Household'),
    (3, 'Pay Bill to 888880 - KPLC PREPAID Acc. 5432109', 1500, 'Pay Bill', 'Household'),
    (5, 'Pay Bill to 300300 - FIBERLINK HOME INTERNET Acc. KD2201', 2999, 'Pay Bill', 'Household'),
    (6, 'Customer Transfer to 0722***913 - MUM (SCHOOL FEES SUPPORT)', 5000, 'Send Money', 'Other'),
    (15, 'Pay Bill to 888880 - KPLC PREPAID Acc. 5432109', 1000, 'Pay Bill', 'Household'),
    (20, 'Pay Bill to 200400 - AFYA CLINIC Acc. KD-DEMO', 1200, 'Pay Bill', 'Health'),
]

# Everyday spending: (details, low, high, type label, category, times per month)
EVERYDAY = [
    ('Merchant Payment to CITY FRESH SUPERMARKET Till 551204', 900, 4200, 'Buy Goods', 'Food', 6),
    ('Merchant Payment to MAMA ACHIENG FOOD KIOSK Till 220913', 150, 450, 'Buy Goods', 'Food', 10),
    ('Merchant Payment to UPTOWN COFFEE HOUSE Till 778120', 350, 900, 'Buy Goods', 'Food', 4),
    ('Merchant Payment to SUPERMETRO MATATU SACCO Till 304118', 80, 150, 'Buy Goods', 'Transport', 14),
    ('Merchant Payment to RIDEON TAXIS Till 991233', 450, 1300, 'Buy Goods', 'Transport', 3),
    ('Airtime Purchase SAFARICOM', 50, 200, 'Airtime', 'Airtime', 5),
    ('Data Bundle Purchase SAFARICOM 4GB', 500, 500, 'Airtime', 'Airtime', 1),
    ('Merchant Payment to WELLCARE PHARMACY Till 610044', 300, 1800, 'Buy Goods', 'Health', 1),
    ('Merchant Payment to THREADS & CO BOUTIQUE Till 450129', 1500, 4500, 'Buy Goods', 'Shopping', 1),
    ('Merchant Payment to STARLIGHT CINEMAS Till 118822', 700, 1400, 'Buy Goods', 'Entertainment', 1),
    ('Customer Transfer to 0711***404 - KEVIN (SPLIT DINNER)', 400, 1200, 'Send Money', 'Entertainment', 1),
]


def _month_starts(today: date, months: int) -> list[date]:
    first = today.replace(day=1)
    starts = []
    for _ in range(months):
        starts.append(first)
        first = (first - timedelta(days=1)).replace(day=1)
    return sorted(starts)


def _at(day: date, rng: random.Random, start_hour: int = 7, end_hour: int = 21) -> datetime:
    return datetime.combine(day, time(rng.randint(start_hour, end_hour), rng.randint(0, 59), rng.randint(0, 59)))


def build_sample_rows(today: date | None = None, *, seed: int = 2026) -> list[StatementRow]:
    """About three months of believable, entirely fictional M-Pesa activity up to today."""
    today = today or timezone.localdate()
    rng = random.Random(seed)
    rows: list[StatementRow] = []

    for month_start in _month_starts(today, DEMO_MONTHS):
        def day(n: int) -> date | None:
            try:
                d = month_start.replace(day=n)
            except ValueError:
                return None
            return d if d <= today else None

        # Income: salary on the 25th (or the last weekday before), plus freelance work.
        payday = day(25)
        if payday:
            while payday.weekday() >= 5:
                payday -= timedelta(days=1)
            rows.append(StatementRow(_at(payday, rng, 9, 11), 'Business Payment from 600123 - BRIGHTPATH DIGITAL LTD Salary',
                                     Decimal('68500'), 'in', 'Business Payment', None))
        for n in rng.sample(range(2, 24), 2):
            if (d := day(n)):
                rows.append(StatementRow(_at(d, rng), 'Funds received from 0733***221 - NJERI DESIGNS (LOGO PROJECT)',
                                         Decimal(rng.choice([3500, 6000, 8500])), 'in', 'Receive Money', None))

        for n, details, amount, label, category in MONTHLY:
            if (d := day(n)):
                rows.append(StatementRow(_at(d, rng), details, Decimal(amount), 'out', label, category))

        for details, low, high, label, category, per_month in EVERYDAY:
            for n in sorted(rng.sample(range(1, 29), per_month)):
                if (d := day(n)):
                    amount = Decimal(low if low == high else rng.randrange(low, high + 1, 10))
                    rows.append(StatementRow(_at(d, rng), details, amount, 'out', label, category))

        # Savings: move money to M-Shwari after payday.
        if payday and (d := day(min(payday.day + 1, 28))):
            rows.append(StatementRow(_at(d, rng), 'M-Shwari Deposit SAFARICOM', Decimal('6000'), 'out', 'M-Shwari', 'Other'))

    rows.sort(key=lambda r: r.when)
    return _make_unique(rows)


def _make_unique(rows: list[StatementRow]) -> list[StatementRow]:
    """The importer treats two rows with the same date, amount and direction as one transaction,
    so nudge exact repeats (e.g. two KSh 100 fares on one day) by a few shillings."""
    seen = set()
    for row in rows:
        key = (row.when.date(), row.amount, row.direction)
        while key in seen:
            row.amount += Decimal('10')
            key = (row.when.date(), row.amount, row.direction)
        seen.add(key)
    return rows


def render_statement_pdf(rows: list[StatementRow]) -> io.BytesIO:
    """Render rows as a multi-page M-Pesa style PDF statement (header repeated on every page)."""
    opening = Decimal('12450.00')
    balance = opening
    table_rows = [STATEMENT_HEADERS]
    for row in rows:
        balance += row.amount if row.direction == 'in' else -row.amount
        table_rows.append([
            row.when.strftime('%Y-%m-%d %H:%M:%S'),
            row.details,
            f'{row.amount:,.2f}' if row.direction == 'out' else '',
            f'{row.amount:,.2f}' if row.direction == 'in' else '',
            f'{balance:,.2f}',
            row.type_label,
        ])

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), leftMargin=12 * mm, rightMargin=12 * mm,
                            topMargin=12 * mm, bottomMargin=12 * mm, title='Sample M-Pesa statement (fictional)')
    styles = getSampleStyleSheet()
    period = f"{rows[0].when:%d %b %Y} to {rows[-1].when:%d %b %Y}" if rows else ''
    story = [
        Paragraph('M-PESA STATEMENT (SAMPLE)', styles['Title']),
        Paragraph(f'Customer: DEMO USER &nbsp;&nbsp; Mobile: 0700 000 000 &nbsp;&nbsp; Period: {period}', styles['Normal']),
        Paragraph('Fictional data generated by Kiasi for demonstration. Not a real statement.', styles['Italic']),
        Spacer(1, 6 * mm),
    ]
    table = Table(table_rows, repeatRows=1, colWidths=[38 * mm, 118 * mm, 24 * mm, 24 * mm, 28 * mm, 34 * mm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2E7D32')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTSIZE', (0, 0), (-1, -1), 7.5),
        ('ALIGN', (2, 1), (4, -1), 'RIGHT'),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#BDBDBD')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5F5')]),
    ]))
    story.append(table)
    doc.build(story)
    buffer.seek(0)
    return buffer


def sample_statement_pdf(today: date | None = None) -> io.BytesIO:
    return render_statement_pdf(build_sample_rows(today))


def _demo_is_fresh(user: User) -> bool:
    latest = Transaction.objects.filter(user=user).order_by('-date').values_list('date', flat=True).first()
    return bool(latest) and (timezone.localdate() - latest).days <= STALE_AFTER_DAYS


def get_demo_user() -> User:
    """Return the shared demo user, (re)filling its data when it is empty or stale."""
    from .statement_import.pipeline import StatementImportPipeline
    from .views import create_default_categories

    user, created = User.objects.get_or_create(username=DEMO_USERNAME)
    if created:
        user.set_unusable_password()  # only reachable through the demo login endpoint
        user.save(update_fields=['password'])
    if _demo_is_fresh(user):
        return user

    with db_transaction.atomic():
        # Start clean: visitors share this account and may have edited or cleared it.
        Transaction.objects.filter(user=user).delete()
        Budget.objects.filter(user=user).delete()
        Goal.objects.filter(user=user).delete()
        user.import_sessions.all().delete()
        create_default_categories(user)

        today = timezone.localdate()
        rows = build_sample_rows(today)
        StatementImportPipeline(user).run(render_statement_pdf(rows), SAMPLE_FILENAME)
        _review_like_a_user(user, rows, today)
        _add_budgets_and_goal(user, today)
    return user


def _review_like_a_user(user: User, rows: list[StatementRow], today: date) -> None:
    """File imported transactions into categories, as the review sheets would, leaving a few
    spending rows from more than a week ago in the review queue. Older rows keep today's and
    this week's charts fully categorised, which is what a first-time visitor sees."""
    categories = {c.name: c for c in Category.objects.filter(user=user)}
    by_details = {row.details: row.category for row in rows}
    imported = list(Transaction.objects.filter(user=user, source='statement').order_by('-date', '-id'))
    week_ago = today - timedelta(days=7)
    left_for_review = {
        txn.id for txn in imported if txn.date < week_ago and txn.transaction_type == 'spending'
    }
    left_for_review = set(sorted(left_for_review, reverse=True)[:LEFT_FOR_REVIEW])
    for txn in imported:
        if txn.id in left_for_review:
            continue
        name = by_details.get(txn.description)
        txn.category = categories.get(name) if name else None
        txn.lifecycle_status = 'reviewed'
        txn.save(update_fields=['category', 'lifecycle_status'])


def _add_budgets_and_goal(user: User, today: date) -> None:
    month = today.replace(day=1)
    for name, amount in (('Food', 14000), ('Transport', 4500), ('Entertainment', 3000), ('Shopping', 4000)):
        category = Category.objects.filter(user=user, name=name).first()
        if category:
            Budget.objects.create(user=user, category=category, amount=Decimal(amount), month=month)
    Goal.objects.create(
        user=user,
        name='Emergency fund',
        target_amount=Decimal('120000'),
        current_amount=Decimal('42000'),
        target_date=today + timedelta(days=240),
        description='Three months of rent and essentials',
    )
