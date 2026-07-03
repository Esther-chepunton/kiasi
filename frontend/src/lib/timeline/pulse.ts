import { format, startOfWeek, endOfWeek } from 'date-fns';
import { getBehaviouralCategoryLabel } from './categories';
import { getStreakDays } from './identity';
import { isNeedsReview } from './lifecycle';
import { sumAmounts } from './metrics';
import { filterSpending, getTransactionsForWeek } from './selectors';
import type { TimelineTransaction } from './types';

export interface PulseCategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: string;
}

export interface PulseWeeklySummary {
  weekStart: Date;
  weekEnd: Date;
  weekLabel: string;
  total: number;
  transactionCount: number;
  daysWithData: number;
}

export function getWeeklySummary(
  transactions: TimelineTransaction[],
  reference = new Date()
): PulseWeeklySummary {
  const weekStart = startOfWeek(reference);
  const weekEnd = endOfWeek(reference);
  const weekSpending = filterSpending(getTransactionsForWeek(transactions, reference));

  return {
    weekStart,
    weekEnd,
    weekLabel: `${format(weekStart, 'MMM d')} — ${format(weekEnd, 'MMM d')}`,
    total: sumAmounts(weekSpending),
    transactionCount: weekSpending.length,
    daysWithData: new Set(weekSpending.map((t) => t.date)).size,
  };
}

export function getCategoryBreakdown(
  transactions: TimelineTransaction[],
  reference = new Date()
): PulseCategoryBreakdownItem[] {
  const weekSpending = filterSpending(getTransactionsForWeek(transactions, reference));
  const categoryMap: Record<string, number> = {};

  weekSpending.forEach((t) => {
    const catName = getBehaviouralCategoryLabel(t);
    categoryMap[catName] = (categoryMap[catName] || 0) + Number(t.amount);
  });

  const sorted = Object.entries(categoryMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const total = sorted.reduce((sum, item) => sum + item.amount, 0);
  return sorted.map((item) => ({
    ...item,
    percentage: total > 0 ? ((item.amount / total) * 100).toFixed(0) : '0',
  }));
}

export function getPulseObservations(
  transactions: TimelineTransaction[],
  reference = new Date()
): string[] {
  const obs: string[] = [];
  const needsReviewCount = transactions.filter(isNeedsReview).length;

  if (needsReviewCount > 0) {
    obs.push(
      `${needsReviewCount} imported move${needsReviewCount === 1 ? '' : 's'} still need your categories`
    );
  }

  const weekSpending = filterSpending(getTransactionsForWeek(transactions, reference));
  if (weekSpending.length === 0) return obs;

  const breakdown = getCategoryBreakdown(transactions, reference);
  if (breakdown.length > 0) {
    obs.push(
      `${breakdown[0].category} is your biggest move this week — ${breakdown[0].percentage}% of what you spent`
    );
  }

  const smallSpends = weekSpending.filter((t) => Number(t.amount) < 100);
  if (smallSpends.length > 0) {
    const smallTotal = sumAmounts(smallSpends);
    obs.push(`your smaller spends (under 100 KES) add up to ${smallTotal.toFixed(0)} KES this week`);
  }

  const weeklyStreakDays = getStreakDays(weekSpending);
  if (weeklyStreakDays > 0) {
    obs.push(
      `you've been logging ${weeklyStreakDays} days in a row this week — that's the habit forming`
    );
  }

  return obs;
}

export function getPulseInsights(transactions: TimelineTransaction[], reference = new Date()) {
  const weekly = getWeeklySummary(transactions, reference);
  const categoryBreakdown = getCategoryBreakdown(transactions, reference);
  const observations = getPulseObservations(transactions, reference);

  return { weekly, categoryBreakdown, observations };
}
