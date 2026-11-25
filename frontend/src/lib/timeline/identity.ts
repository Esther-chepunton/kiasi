import { format, parseISO } from 'date-fns';
import { getBehaviouralCategoryLabel } from './categories';
import { getCalendarSpan } from './selectors';
import type { PredictStage, TimelineTransaction } from './types';

export function getStreakDays(transactions: TimelineTransaction[]): number {
  const spending = transactions.filter((t) => t.transaction_type === 'spending');
  if (spending.length === 0) return 0;
  const uniqueDates = new Set(spending.map((t) => format(parseISO(t.date), 'yyyy-MM-dd')));
  return uniqueDates.size;
}

export function getConsecutiveStreak(transactions: TimelineTransaction[]): number {
  const spending = transactions.filter((t) => t.transaction_type === 'spending');
  if (spending.length === 0) return 0;

  const sortedTxs = [...spending].sort(
    (a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()
  );

  const uniqueDates: Date[] = [];
  const seenDates = new Set<string>();

  for (const tx of sortedTxs) {
    const dateStr = format(parseISO(tx.date), 'yyyy-MM-dd');
    if (!seenDates.has(dateStr)) {
      uniqueDates.push(parseISO(tx.date));
      seenDates.add(dateStr);
    }
  }

  if (uniqueDates.length === 0) return 0;

  let consecutiveDays = 1;
  let currentDate = uniqueDates[0];

  for (let i = 1; i < uniqueDates.length; i++) {
    const nextDate = new Date(currentDate);
    nextDate.setDate(nextDate.getDate() - 1);
    const expected = format(nextDate, 'yyyy-MM-dd');
    const actual = format(uniqueDates[i], 'yyyy-MM-dd');

    if (actual === expected) {
      consecutiveDays++;
      currentDate = uniqueDates[i];
    } else {
      break;
    }
  }

  return consecutiveDays;
}

export function getIdentityLabel(streak: number): string {
  if (streak < 1) return "start tracking";
  if (streak < 7) return "you're a noticer";
  if (streak < 14) return "you're building awareness";
  if (streak < 30) return "you're becoming intentional";
  return "you track your life";
}

export interface GrowthMetrics {
  hasEnoughData: boolean;
  avgPerDay: number;
  avgPerDayThen: number;
  topMoodNow: string;
  topMoodThen: string;
  topCategoryNow: string;
  topCategoryThen: string;
}

export function getGrowthMetrics(transactions: TimelineTransaction[]): GrowthMetrics {
  const empty: GrowthMetrics = {
    hasEnoughData: false,
    avgPerDay: 0,
    avgPerDayThen: 0,
    topMoodNow: '',
    topMoodThen: '',
    topCategoryNow: '',
    topCategoryThen: '',
  };

  if (transactions.length < 2) return empty;

  const cutoffIdx = Math.max(1, Math.floor(transactions.length * 0.3));
  const thenTxs = transactions.slice(cutoffIdx);
  const nowTxs = transactions.slice(0, cutoffIdx);

  const firstDate = parseISO(transactions[transactions.length - 1].date).getTime();
  const lastDate = parseISO(transactions[0].date).getTime();
  const daysSpan = Math.max(1, Math.floor((lastDate - firstDate) / (24 * 60 * 60 * 1000)) + 1);

  const avgPerDay = Math.round((nowTxs.length / Math.max(1, daysSpan * 0.3)) * 10) / 10;
  const avgPerDayThen = Math.round((thenTxs.length / Math.max(1, daysSpan * 0.7)) * 10) / 10;

  const moodCountNow: Record<string, number> = {};
  const moodCountThen: Record<string, number> = {};
  nowTxs.forEach((t) => {
    if (t.mood) moodCountNow[t.mood] = (moodCountNow[t.mood] || 0) + 1;
  });
  thenTxs.forEach((t) => {
    if (t.mood) moodCountThen[t.mood] = (moodCountThen[t.mood] || 0) + 1;
  });

  const topMoodNow =
    Object.entries(moodCountNow).length > 0
      ? Object.entries(moodCountNow).sort((a, b) => b[1] - a[1])[0][0]
      : '';
  const topMoodThen =
    Object.entries(moodCountThen).length > 0
      ? Object.entries(moodCountThen).sort((a, b) => b[1] - a[1])[0][0]
      : '';

  const catCountNow: Record<string, number> = {};
  const catCountThen: Record<string, number> = {};
  nowTxs.forEach((t) => {
    const catName = getBehaviouralCategoryLabel(t);
    catCountNow[catName] = (catCountNow[catName] || 0) + 1;
  });
  thenTxs.forEach((t) => {
    const catName = getBehaviouralCategoryLabel(t);
    catCountThen[catName] = (catCountThen[catName] || 0) + 1;
  });

  return {
    hasEnoughData: true,
    avgPerDay,
    avgPerDayThen,
    topMoodNow,
    topMoodThen,
    topCategoryNow: Object.entries(catCountNow).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
    topCategoryThen: Object.entries(catCountThen).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
  };
}

export interface Milestone {
  id: string;
  icon: string;
  label: string;
  subLabel: string;
  unlocked: boolean;
}

export function getMilestones(
  transactions: TimelineTransaction[],
  predictStage: PredictStage
): Milestone[] {
  const span = getCalendarSpan(transactions);

  return [
    { id: 'first-move', icon: 'flag', label: 'first move', subLabel: 'logged', unlocked: transactions.length >= 1 },
    { id: '7-days', icon: 'calendar', label: '7 days', subLabel: 'tracked', unlocked: span.uniqueDays >= 7 },
    { id: 'tiny-tracker', icon: 'coins', label: 'tiny tracker', subLabel: '5 KES logged', unlocked: transactions.some((t) => t.amount === 5) },
    { id: '30-days', icon: 'calendar-check', label: '30 days', subLabel: 'history', unlocked: span.daySpan >= 30 },
    { id: 'pulse-unlocked', icon: 'chart-pie', label: 'pulse unlocked', subLabel: '7 days', unlocked: span.uniqueDays >= 7 },
    { id: 'predict-stage-2', icon: 'trending-up', label: 'predict growing', subLabel: 'week insights', unlocked: predictStage >= 2 },
  ];
}

export function getIdentityInsights(
  transactions: TimelineTransaction[],
  predictStage: PredictStage
) {
  const streak = getConsecutiveStreak(transactions);
  return {
    streak,
    identityLabel: getIdentityLabel(streak),
    growth: getGrowthMetrics(transactions),
    milestones: getMilestones(transactions, predictStage),
  };
}
