import { parseISO } from 'date-fns';
import { aggregateByBehaviouralCategory } from './categories';
import {
  getAverageDailySpend,
  getBurnRate,
  getDaysTracked,
  getIncomeDepletionDays,
  getSpendingTrend,
  sumAmounts,
} from './metrics';
import {
  filterSpending,
  getCalendarSpan,
  getTransactionsForMonth,
  getTransactionsForWeek,
} from './selectors';
import type { PredictStage, TimelineTransaction } from './types';

export interface ScenarioOption {
  id: string;
  label: string;
  description: string;
  adjustment: Record<string, number>;
}

export const SCENARIOS: ScenarioOption[] = [
  { id: 'airtime', label: 'Cut airtime 50%', description: 'reduce airtime spend by half', adjustment: { airtime: -50 } },
  { id: 'food', label: 'Reduce food spend 20%', description: 'cut meals and groceries by a fifth', adjustment: { food: -20 } },
  { id: 'daily', label: 'Save 100 KES daily', description: 'reduce all categories proportionally', adjustment: { '*': -10 } },
];

export function getPredictStage(transactions: TimelineTransaction[]): PredictStage {
  const span = getCalendarSpan(transactions);
  if (span.uniqueDays < 7) return 1;
  if (span.daySpan < 30 && span.monthSpan < 2) return 2;
  if (span.monthSpan < 2) return 3;
  return 4;
}

export interface Stage1Insights {
  daysTracked: number;
  avgDailySpend: number;
  burnRate: number;
  trend: 'up' | 'down' | 'flat';
}

export function getStage1Insights(transactions: TimelineTransaction[]): Stage1Insights {
  return {
    daysTracked: getDaysTracked(transactions),
    avgDailySpend: Math.round(getAverageDailySpend(filterSpending(transactions))),
    burnRate: Math.round(getBurnRate(filterSpending(transactions))),
    trend: getSpendingTrend(transactions),
  };
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percent: number;
}

export interface MonthData {
  categories: CategoryBreakdownItem[];
  total: number;
  transactionCount: number;
}

export function getMonthData(transactions: TimelineTransaction[], reference = new Date()): MonthData {
  const monthTransactions = filterSpending(getTransactionsForMonth(transactions, reference));
  const totals = aggregateByBehaviouralCategory(monthTransactions);
  const total = sumAmounts(monthTransactions);
  const categories = Object.entries(totals)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
  return { categories, total, transactionCount: monthTransactions.length };
}

export interface ProjectionItem {
  category: string;
  currentPercent: number;
  projectedPercent: number;
  projectedAmount: number;
}

export function getProjections(monthData: MonthData, reference = new Date()): ProjectionItem[] {
  if (monthData.transactionCount === 0) return [];
  const daysInMonth = new Date(reference.getFullYear(), reference.getMonth() + 1, 0).getDate();
  const currentDay = reference.getDate();
  const projectFactor = daysInMonth / Math.max(1, currentDay);
  const totalProjected = Math.round(monthData.total * projectFactor);

  return monthData.categories.slice(0, 3).map((cat) => {
    const projectedAmount = Math.round(cat.amount * projectFactor);
    return {
      category: cat.category,
      currentPercent: cat.percent,
      projectedPercent: totalProjected > 0 ? Math.round((projectedAmount / totalProjected) * 100) : 0,
      projectedAmount,
    };
  });
}

export function getObservations(
  projections: ProjectionItem[],
  monthData: MonthData,
  reference = new Date()
): string[] {
  if (projections.length === 0) return [];
  const insights: string[] = [];

  const biggestChange = projections.reduce((max, p) =>
    Math.abs(p.projectedPercent - p.currentPercent) >
    Math.abs(max.projectedPercent - max.currentPercent) ? p : max
  );

  if (biggestChange.projectedPercent > biggestChange.currentPercent) {
    insights.push(
      `${biggestChange.category} may take ${biggestChange.projectedPercent}% of your spend next month — up from ${biggestChange.currentPercent}% this month.`
    );
  } else if (biggestChange.projectedPercent < biggestChange.currentPercent) {
    insights.push(
      `${biggestChange.category} could settle to ${biggestChange.projectedPercent}% next month — down from ${biggestChange.currentPercent}% this month.`
    );
  }

  if (monthData.total > 0) {
    const dailyAvg = monthData.total / Math.max(1, reference.getDate());
    const projectedMonthly = Math.round(dailyAvg * 30);
    insights.push(`At this pace, you could spend around ${projectedMonthly.toLocaleString()} KES over a full month.`);
  }

  return insights.slice(0, 2);
}

export interface ScenarioResult {
  scenario: string;
  currentProjected: number;
  afterAdjustment: number;
  breathing: number;
}

export function getScenarioResult(
  scenarioId: string | null,
  monthData: MonthData,
  reference = new Date()
): ScenarioResult | null {
  if (!scenarioId || monthData.total === 0) return null;
  const scenario = SCENARIOS.find((s) => s.id === scenarioId);
  if (!scenario) return null;

  const dailyAvg = monthData.total / Math.max(1, reference.getDate());
  const projectedMonthly = Math.round(dailyAvg * 30);
  let reduction = 0;

  if (scenario.adjustment['*']) {
    reduction = Math.round(projectedMonthly * (Math.abs(scenario.adjustment['*']) / 100));
  } else {
    Object.entries(scenario.adjustment).forEach(([cat, percent]) => {
      const catData = monthData.categories.find(
        (c) => c.category.toLowerCase() === cat.toLowerCase()
      );
      if (catData) {
        const catProjected = Math.round((catData.amount / monthData.total) * projectedMonthly);
        reduction += Math.round(catProjected * (Math.abs(percent) / 100));
      }
    });
  }

  return {
    scenario: scenario.label,
    currentProjected: projectedMonthly,
    afterAdjustment: projectedMonthly - reduction,
    breathing: reduction,
  };
}

export interface Stage2Insights {
  weekTotal: number;
  weekDaysWithData: number;
  topCategory: string | null;
  weekOverWeekChange: number | null;
  nextWeekProjection: number;
}

export function getStage2Insights(transactions: TimelineTransaction[], reference = new Date()): Stage2Insights {
  const thisWeek = filterSpending(getTransactionsForWeek(transactions, reference));
  const lastWeekRef = new Date(reference);
  lastWeekRef.setDate(lastWeekRef.getDate() - 7);
  const lastWeek = filterSpending(getTransactionsForWeek(transactions, lastWeekRef));

  const weekTotal = sumAmounts(thisWeek);
  const lastWeekTotal = sumAmounts(lastWeek);
  const weekDays = new Set(thisWeek.map((t) => t.date)).size;

  const totals = aggregateByBehaviouralCategory(thisWeek);
  const topEntry = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];

  const dailyAvg = weekDays > 0 ? weekTotal / weekDays : 0;

  return {
    weekTotal: Math.round(weekTotal),
    weekDaysWithData: weekDays,
    topCategory: topEntry?.[0] ?? null,
    weekOverWeekChange:
      lastWeekTotal > 0 ? Math.round(((weekTotal - lastWeekTotal) / lastWeekTotal) * 100) : null,
    nextWeekProjection: Math.round(dailyAvg * 7),
  };
}

export interface Stage3Insights {
  monthTotal: number;
  incomeDepletionDays: number | null;
  nextMonthProjection: number;
}

export function getStage3Insights(transactions: TimelineTransaction[], reference = new Date()): Stage3Insights {
  const monthData = getMonthData(transactions, reference);
  const burnRate = getBurnRate(filterSpending(transactions));
  const daysInMonth = new Date(reference.getFullYear(), reference.getMonth() + 1, 0).getDate();
  const projectFactor = daysInMonth / Math.max(1, reference.getDate());

  return {
    monthTotal: Math.round(monthData.total),
    incomeDepletionDays: getIncomeDepletionDays(transactions, burnRate),
    nextMonthProjection: Math.round(monthData.total * projectFactor),
  };
}

export interface Stage4Insights {
  monthSpan: number;
  topCategoryStability: string;
  trajectory: 'increasing' | 'decreasing' | 'stable';
}

export function getStage4Insights(transactions: TimelineTransaction[]): Stage4Insights {
  const span = getCalendarSpan(transactions);
  const spending = filterSpending(transactions);
  const totals = aggregateByBehaviouralCategory(spending);
  const topCategory = Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Uncategorized';

  const sorted = [...spending].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  const midpoint = Math.ceil(sorted.length / 2);
  const firstHalf = sumAmounts(sorted.slice(0, midpoint));
  const secondHalf = sumAmounts(sorted.slice(midpoint));

  let trajectory: 'increasing' | 'decreasing' | 'stable' = 'stable';
  if (secondHalf > firstHalf * 1.15) trajectory = 'increasing';
  else if (secondHalf < firstHalf * 0.85) trajectory = 'decreasing';

  return {
    monthSpan: span.monthSpan,
    topCategoryStability: topCategory,
    trajectory,
  };
}

export function getPredictInsights(transactions: TimelineTransaction[], reference = new Date()) {
  const stage = getPredictStage(transactions);
  const monthData = getMonthData(transactions, reference);
  const projections = getProjections(monthData, reference);
  const observations = getObservations(projections, monthData, reference);

  return {
    stage,
    stage1: getStage1Insights(transactions),
    stage2: getStage2Insights(transactions, reference),
    stage3: getStage3Insights(transactions, reference),
    stage4: getStage4Insights(transactions),
    monthData,
    projections,
    observations,
  };
}
