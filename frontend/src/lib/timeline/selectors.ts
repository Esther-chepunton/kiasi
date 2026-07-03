import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import type { CalendarSpan, TimelineTransaction } from './types';

export function getDateKey(dateStr: string): string {
  return format(parseISO(dateStr), 'yyyy-MM-dd');
}

export function getTodayKey(reference = new Date()): string {
  return format(reference, 'yyyy-MM-dd');
}

export function getTransactionsForDate(
  transactions: TimelineTransaction[],
  dateKey: string
): TimelineTransaction[] {
  return transactions.filter((t) => getDateKey(t.date) === dateKey);
}

export function getTransactionsForToday(
  transactions: TimelineTransaction[],
  reference = new Date()
): TimelineTransaction[] {
  return getTransactionsForDate(transactions, getTodayKey(reference));
}

export function getTransactionsForWeek(
  transactions: TimelineTransaction[],
  reference = new Date()
): TimelineTransaction[] {
  const weekStart = startOfWeek(reference);
  const weekEnd = endOfWeek(reference);
  return transactions.filter((t) => {
    const txnDate = parseISO(t.date);
    return txnDate >= weekStart && txnDate <= weekEnd;
  });
}

export function getTransactionsForMonth(
  transactions: TimelineTransaction[],
  reference = new Date()
): TimelineTransaction[] {
  const monthStart = startOfMonth(reference);
  const monthEnd = endOfMonth(reference);
  return transactions.filter((t) => {
    const txnDate = parseISO(t.date);
    return txnDate >= monthStart && txnDate <= monthEnd;
  });
}

export function getUniqueCalendarDays(transactions: TimelineTransaction[]): string[] {
  const dates = new Set(transactions.map((t) => getDateKey(t.date)));
  return Array.from(dates).sort();
}

export function getCalendarSpan(transactions: TimelineTransaction[]): CalendarSpan {
  if (transactions.length === 0) {
    return { uniqueDays: 0, earliestDate: null, latestDate: null, daySpan: 0, monthSpan: 0 };
  }

  const uniqueDays = getUniqueCalendarDays(transactions);
  const earliest = uniqueDays[0];
  const latest = uniqueDays[uniqueDays.length - 1];
  const earliestMs = parseISO(earliest).getTime();
  const latestMs = parseISO(latest).getTime();
  const daySpan = Math.max(1, Math.floor((latestMs - earliestMs) / (24 * 60 * 60 * 1000)) + 1);

  const earliestMonth = parseISO(earliest).getFullYear() * 12 + parseISO(earliest).getMonth();
  const latestMonth = parseISO(latest).getFullYear() * 12 + parseISO(latest).getMonth();
  const monthSpan = latestMonth - earliestMonth + 1;

  return {
    uniqueDays: uniqueDays.length,
    earliestDate: earliest,
    latestDate: latest,
    daySpan,
    monthSpan,
  };
}

export function filterSpending(transactions: TimelineTransaction[]): TimelineTransaction[] {
  return transactions.filter((t) => t.transaction_type === 'spending');
}

export function filterIncome(transactions: TimelineTransaction[]): TimelineTransaction[] {
  return transactions.filter((t) => t.transaction_type === 'income');
}
