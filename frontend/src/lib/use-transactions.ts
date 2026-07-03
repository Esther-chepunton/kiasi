'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import type { ImportSummary, TimelineTransaction } from '@/lib/timeline/types';

export type { TimelineTransaction as SharedTransaction } from '@/lib/timeline/types';
export type { MpesaTransactionType, PaymentChannel, LifecycleStatus, EntryMethod } from '@/lib/timeline/types';

export {
  getBehaviouralCategoryLabel,
  getPaymentChannelLabel,
  isNeedsReview,
  transactionNeedsReview,
  getActiveCategories,
  getPredictInsights,
  getPredictStage,
  getScenarioResult,
  getPulseInsights,
  getIdentityInsights,
  getTransactionsForToday,
  getCalendarSpan,
  sortForReviewQueue,
  SCENARIOS,
} from '@/lib/timeline';

/** @deprecated Use getBehaviouralCategoryLabel */
export function getTransactionCategoryLabel(txn: {
  category?: { name: string } | null;
}): string {
  if (txn.category?.name) return txn.category.name;
  return 'Uncategorized';
}

export const MPESA_TYPE_LABELS = {
  send_money: 'Send Money',
  send_to_till: 'Send to Till',
  paybill: 'Paybill',
  safaricom: 'Safaricom',
  mpesa_transfer: 'M-Pesa Transfer',
  kplc_prepaid: 'KPLC Prepaid',
} as const;

interface TransactionStore {
  transactions: TimelineTransaction[];
  isLoading: boolean;
  error: string | null;
  lastImportSummary: ImportSummary | null;
  historyUpdatedAt: number | null;
}

const store: TransactionStore = {
  transactions: [],
  isLoading: false,
  error: null,
  lastImportSummary: null,
  historyUpdatedAt: null,
};

const listeners = new Set<() => void>();
let shouldForceFetch = false;

function notify() {
  listeners.forEach((listener) => listener());
}

async function fetchAllTransactions(): Promise<TimelineTransaction[]> {
  const all: TimelineTransaction[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await apiClient.getTransactions({ page, page_size: 100 });
    const raw = response.data?.results ?? response.data;
    const data = Array.isArray(raw) ? raw : [];
    all.push(...data);
    hasMore = Boolean(response.data?.next);
    page += 1;
  }

  return all.sort(
    (a, b) =>
      new Date(`${b.date}T${b.time || '00:00:00'}`).getTime() -
      new Date(`${a.date}T${a.time || '00:00:00'}`).getTime()
  );
}

async function fetchTransactions() {
  store.isLoading = true;
  store.error = null;
  notify();

  try {
    store.transactions = await fetchAllTransactions();
  } catch (error) {
    console.error('Shared transaction refresh failed', error);
    store.error = 'moves could not load yet';
  } finally {
    store.isLoading = false;
    notify();
  }
}

export function resetTransactionsCache() {
  store.transactions = [];
  store.error = null;
  store.isLoading = false;
  store.lastImportSummary = null;
  store.historyUpdatedAt = null;
  shouldForceFetch = true;
  notify();
}

export function setLastImportSummary(summary: ImportSummary) {
  store.lastImportSummary = summary;
  const added = summary.added ?? summary.created;
  const matched = summary.matched_existing ?? summary.enriched;
  if (summary.outcome === 'imported' && (matched > 0 || added > 0)) {
    store.historyUpdatedAt = Date.now();
  }
  notify();
}

export function clearImportBanner() {
  store.lastImportSummary = null;
  store.historyUpdatedAt = null;
  notify();
}

export function useTransactions() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((version) => version + 1);
    listeners.add(listener);

    if (shouldForceFetch || (!store.isLoading && store.transactions.length === 0)) {
      shouldForceFetch = false;
      void fetchTransactions();
    }

    return () => {
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(async () => {
    await fetchTransactions();
  }, []);

  return {
    transactions: store.transactions,
    isLoading: store.isLoading,
    error: store.error,
    lastImportSummary: store.lastImportSummary,
    historyUpdatedAt: store.historyUpdatedAt,
    refresh,
    clearImportBanner,
  };
}
