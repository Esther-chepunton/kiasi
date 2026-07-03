import type { TimelineTransaction } from './types';
import { EXPENSE_CATEGORY_NAMES, getBehaviouralLabel } from './behaviour';

export const ACTIVE_CATEGORY_NAMES = EXPENSE_CATEGORY_NAMES;

export function getBehaviouralCategoryLabel(txn: TimelineTransaction): string {
  return getBehaviouralLabel(txn);
}

export function aggregateByBehaviouralCategory(
  transactions: TimelineTransaction[]
): Record<string, number> {
  const totals: Record<string, number> = {};
  transactions.forEach((t) => {
    const label = getBehaviouralLabel(t);
    totals[label] = (totals[label] || 0) + Number(t.amount);
  });
  return totals;
}

export function getTopBehaviouralCategory(
  transactions: TimelineTransaction[]
): { category: string; amount: number; percentage: number } | null {
  const totals = aggregateByBehaviouralCategory(transactions);
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  const total = entries.reduce((sum, [, amt]) => sum + amt, 0);
  const [category, amount] = entries[0];
  return {
    category,
    amount,
    percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
  };
}

export { isBehaviourComplete } from './behaviour';
