import type { TimelineTransaction } from './types';

export const EXPENSE_CATEGORY_NAMES = [
  'Transport',
  'Food',
  'Airtime',
  'Household',
  'Health',
  'Shopping',
  'Entertainment',
  'Other',
];

export const SPENDING_TYPES = [
  { label: 'Planned', value: 'planned', icon: 'calendar', description: 'budgeted, expected' },
  { label: 'Impulse', value: 'impulse', icon: 'zap', description: 'in the moment decision' },
  { label: 'Necessity', value: 'necessity', icon: 'shield', description: "couldn't avoid it" },
  { label: 'Emergency', value: 'emergency', icon: 'alert-triangle', description: 'unexpected, had to act' },
  { label: 'Social / Obligation', value: 'social', icon: 'users', description: 'rounds, contributions, harambee' },
];

export const INCOME_SOURCES = [
  { name: 'Salary', value: 'salary', icon: 'briefcase' },
  { name: 'Side Hustle', value: 'side_hustle', icon: 'wrench' },
  { name: 'Business', value: 'business', icon: 'store' },
  { name: 'Family / Parents', value: 'family', icon: 'users' },
  { name: 'Friend', value: 'friend', icon: 'user' },
  { name: 'Loan', value: 'loan', icon: 'landmark' },
  { name: 'Refund', value: 'refund', icon: 'undo' },
  { name: 'Investment', value: 'investment', icon: 'trending-up' },
  { name: 'Other', value: 'other', icon: 'circle-dot' },
];

export function getIncomeSourceLabel(value: string | null | undefined): string {
  if (!value) return 'Uncategorized';
  return INCOME_SOURCES.find((s) => s.value === value)?.name ?? value;
}

export function getSpendingTypeLabel(value: string | null | undefined): string {
  if (!value) return '';
  return SPENDING_TYPES.find((s) => s.value === value)?.label ?? value;
}

export function isExpenseReviewComplete(txn: TimelineTransaction): boolean {
  return Boolean(txn.category?.name && txn.spending_type);
}

export function isIncomeReviewComplete(txn: TimelineTransaction): boolean {
  return Boolean(txn.income_source);
}

export function isBehaviourComplete(txn: TimelineTransaction): boolean {
  if (txn.transaction_type === 'unknown') return false;
  if (txn.transaction_type === 'income') return isIncomeReviewComplete(txn);
  if (txn.transaction_type === 'spending') return isExpenseReviewComplete(txn);
  return false;
}

export function getBehaviouralLabel(txn: TimelineTransaction): string {
  if (txn.transaction_type === 'unknown') return 'Choose direction';
  if (txn.transaction_type === 'income') {
    return getIncomeSourceLabel(txn.income_source);
  }
  if (txn.category?.name) {
    const typeLabel = getSpendingTypeLabel(txn.spending_type);
    return typeLabel ? `${txn.category.name} · ${typeLabel}` : txn.category.name;
  }
  return 'Uncategorized';
}

export function sortForReviewQueue<T extends { date: string; time?: string | null; created_at?: string }>(
  transactions: T[]
): T[] {
  return [...transactions].sort((a, b) => {
    const aTime = new Date(`${a.date}T${a.time || '00:00:00'}`).getTime();
    const bTime = new Date(`${b.date}T${b.time || '00:00:00'}`).getTime();
    if (bTime !== aTime) return bTime - aTime;
    const aCreated = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bCreated = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bCreated - aCreated;
  });
}
