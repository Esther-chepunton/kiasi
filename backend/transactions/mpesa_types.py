"""
M-Pesa statement transaction type classification.
Maps statement type strings to coarse import categories — not behavioral categories.
"""
import re
from typing import Optional

# Order matters: more specific patterns first.
MPESA_TYPE_RULES = [
    ('send_to_till', (
        r'PAY\s*MERCHANT',
        r'BUY\s*GOODS',
        r'MERCHANT\s*PAYMENT',
        r'TILL\s*NUMBER',
    )),
    ('paybill', (
        r'PAY\s*BILL',
        r'PAY\s*BILL\s*ONLINE',
        r'BUSINESS\s*PAYMENT',
        r'CUSTOMER\s*PAYMENT',
    )),
    ('safaricom', (
        r'AIRTIME',
        r'SAFARICOM',
        r'BUNDLE',
        r'\bDATA\b',
        r'FULIZA',
        r'M-SHWARI',
        r'MSHWARI',
    )),
    ('send_money', (
        r'SEND\s*MONEY',
        r'CUSTOMER\s*TRANSFER',
        r'SENT\s*TO',
        r'RECEIVED\s*FROM',
    )),
    ('mpesa_transfer', (
        r'MPESA\s*TRANSFER',
        r'MPESA\s*TRANSFER\s*ONLINE',
        r'MPESA\s*TRANSFER\s*TO',
        r'MPESA\s*TRANSFER\s*FROM',
    )),
    ('kplc_prepaid', (
        r'KPLC\s*PREPAID',
        r'KPLC\s*PREPAID\s*ONLINE',
        r'KPLC\s*PREPAID\s*TO',
        r'KPLC\s*PREPAID\s*FROM',
    )),
    
]

MPESA_TYPE_LABELS = {
    'send_money': 'Send Money',
    'send_to_till': 'Send to Till',
    'paybill': 'Paybill',
    'safaricom': 'Safaricom',
    'mpesa_transfer': 'M-Pesa Transfer',
    'kplc_prepaid': 'KPLC Prepaid',
}


def classify_mpesa_transaction_type(
    type_text: str = '',
    description: str = '',
) -> Optional[str]:
    """
    Classify an M-Pesa row into one of four coarse types.
    Uses dedicated type column text first, then description prefix.
    """
    candidates = [type_text.strip(), description.strip()]
    for candidate in candidates:
        if not candidate:
            continue
        upper = candidate.upper()
        for mpesa_type, patterns in MPESA_TYPE_RULES:
            for pattern in patterns:
                if re.search(pattern, upper):
                    return mpesa_type
    return None
