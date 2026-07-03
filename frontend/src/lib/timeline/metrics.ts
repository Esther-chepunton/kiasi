import type { TimelineTransaction } from './types';
import { filterIncome, filterSpending, getUniqueCalendarDays } from './selectors';

export function sumAmounts(transactions: TimelineTransaction[]): number {
  return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
}

export function getBurnRate(transactions: TimelineTransaction[]): number {
  const spending = filterSpending(transactions);
  if (spending.length === 0) return 0;
  const uniqueDays = new Set(spending.map((t) => t.date)).size;
  return sumAmounts(spending) / Math.max(1, uniqueDays);
}

export function getAverageDailySpend(transactions: TimelineTransaction[]): number {
  return getBurnRate(transactions);
}

export function getSpendingTrend(transactions: TimelineTransaction[]): 'up' | 'down' | 'flat' {
  const spending = filterSpending(transactions);
  if (spending.length < 2) return 'flat';

  const sorted = [...spending].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const midpoint = Math.ceil(sorted.length / 2);
  const firstHalf = sumAmounts(sorted.slice(0, midpoint));
  const secondHalf = sumAmounts(sorted.slice(midpoint));

  if (secondHalf > firstHalf * 1.1) return 'up';
  if (secondHalf < firstHalf * 0.9) return 'down';
  return 'flat';
}

export function getIncomeDepletionDays(
  transactions: TimelineTransaction[],
  burnRate: number
): number | null {
  if (burnRate <= 0) return null;
  const income = sumAmounts(filterIncome(transactions));
  const spending = sumAmounts(filterSpending(transactions));
  const balance = income - spending;
  if (balance <= 0) return 0;
  return Math.round(balance / burnRate);
}

export function getDaysTracked(transactions: TimelineTransaction[]): number {
  return getUniqueCalendarDays(transactions).length;
}
