export type EntryMethod = 'manual' | 'statement' | 'mpesa_csv' | 'email' | 'sms';

export type LifecycleStatus = 'needs_review' | 'reviewed' | 'verified';

export type PaymentChannel =
  | 'cash'
  | 'mpesa_send_money'
  | 'mpesa_till'
  | 'mpesa_paybill'
  | 'mpesa_transfer'
  | 'mpesa_safaricom'
  | 'mpesa_kplc'
  | 'bank'
  | 'card'
  | 'unknown';

export type MpesaTransactionType =
  | 'send_money'
  | 'send_to_till'
  | 'paybill'
  | 'safaricom'
  | 'mpesa_transfer'
  | 'kplc_prepaid';

export interface TimelineTransaction {
  id: number;
  description: string;
  amount: number;
  transaction_type: 'spending' | 'income' | 'unknown';
  category: { name: string; id?: number } | null;
  date: string;
  time?: string | null;
  source?: EntryMethod;
  entry_method?: EntryMethod;
  mpesa_transaction_type?: MpesaTransactionType | null;
  payment_channel?: PaymentChannel | null;
  lifecycle_status?: LifecycleStatus;
  spending_type?: string | null;
  income_source?: string | null;
  needs_review?: boolean;
  notes?: string;
  mood?: string;
  created_at?: string;
}

export interface CategoryOption {
  id: number;
  name: string;
  icon?: string;
  color?: string;
  is_active?: boolean;
}

export interface ImportSummary {
  created: number;
  enriched: number;
  skipped: number;
  needs_review: number;
  added?: number;
  matched_existing?: number;
  processed?: number;
  message?: string;
  session_id?: number;
  outcome?: 'imported' | 'failed' | 'duplicate' | 'no_new_rows' | 'password_required';
}

export interface CalendarSpan {
  uniqueDays: number;
  earliestDate: string | null;
  latestDate: string | null;
  daySpan: number;
  monthSpan: number;
}

export type PredictStage = 1 | 2 | 3 | 4;
