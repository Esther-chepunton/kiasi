import type { MpesaTransactionType, PaymentChannel, TimelineTransaction } from './types';

export const PAYMENT_CHANNEL_LABELS: Record<PaymentChannel, string> = {
  cash: 'Cash',
  mpesa_send_money: 'Send Money',
  mpesa_till: 'Till',
  mpesa_paybill: 'Paybill',
  mpesa_transfer: 'M-Pesa Transfer',
  mpesa_safaricom: 'Safaricom',
  mpesa_kplc: 'KPLC Prepaid',
  bank: 'Bank',
  card: 'Card',
  unknown: 'Unknown',
};

const LEGACY_MPESA_TO_CHANNEL: Record<MpesaTransactionType, PaymentChannel> = {
  send_money: 'mpesa_send_money',
  send_to_till: 'mpesa_till',
  paybill: 'mpesa_paybill',
  safaricom: 'mpesa_safaricom',
  mpesa_transfer: 'mpesa_transfer',
  kplc_prepaid: 'mpesa_kplc',
};

export function getPaymentChannelLabel(txn: TimelineTransaction): string {
  if (txn.payment_channel && PAYMENT_CHANNEL_LABELS[txn.payment_channel]) {
    return PAYMENT_CHANNEL_LABELS[txn.payment_channel];
  }
  if (txn.mpesa_transaction_type) {
    const channel = LEGACY_MPESA_TO_CHANNEL[txn.mpesa_transaction_type];
    if (channel) return PAYMENT_CHANNEL_LABELS[channel];
  }
  if (txn.source === 'manual' || txn.entry_method === 'manual') {
    return PAYMENT_CHANNEL_LABELS.cash;
  }
  return PAYMENT_CHANNEL_LABELS.unknown;
}
