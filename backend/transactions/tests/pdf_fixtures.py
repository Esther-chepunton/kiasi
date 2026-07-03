"""Helpers for building PDF statement fixtures in tests."""
import io

import pikepdf
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle


MPESA_HEADERS = [
    'Completion Time',
    'Details',
    'Withdrawn',
    'Paid In',
    'Balance',
    'Transaction Type',
]

MPESA_ROW = [
    '01/06/2026 10:00:00',
    'Send to shop 1234567890',
    '500.00',
    '',
    '1000.00',
    'Send Money',
]


def build_mpesa_table_pdf(*, password: str | None = None) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    table = Table([MPESA_HEADERS, MPESA_ROW])
    table.setStyle(
        TableStyle(
            [
                ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
            ]
        )
    )
    doc.build([table])
    buffer.seek(0)

    if not password:
        return buffer

    encrypted = io.BytesIO()
    with pikepdf.open(buffer) as pdf:
        pdf.save(
            encrypted,
            encryption=pikepdf.Encryption(
                user=password,
                owner=password,
                R=4,
            ),
        )
    encrypted.seek(0)
    return encrypted
