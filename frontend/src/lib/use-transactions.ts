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
  /** True only while the first page fetch has no data yet — blocks section placeholders, not the shell. */
  isInitialLoading: boolean;
  /** True while additional pages load in the background after the first page renders. */
  isLoadingMore: boolean;
  /** True during a background refresh when cached data is already shown. */
  isRefreshing: boolean;
  error: string | null;
  lastImportSummary: ImportSummary | null;
  historyUpdatedAt: number | null;
}

const store: TransactionStore = {
  transactions: [],
  isInitialLoading: false,
  isLoadingMore: false,
  isRefreshing: false,
  error: null,
  lastImportSummary: null,
  historyUpdatedAt: null,
};

const listeners = new Set<() => void>();
let shouldForceFetch = false;
let fetchPromise: Promise<void> | null = null;
let backgroundFetchPromise: Promise<void> | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}

function sortTransactions(transactions: TimelineTransaction[]): TimelineTransaction[] {
  return [...transactions].sort(
    (a, b) =>
      new Date(`${b.date}T${b.time || '00:00:00'}`).getTime() -
      new Date(`${a.date}T${a.time || '00:00:00'}`).getTime()
  );
}

async function fetchTransactionPage(page: number): Promise<{
  data: TimelineTransaction[];
  hasMore: boolean;
}> {
  const response = await apiClient.getTransactions({ page, page_size: 100 });
  const raw = response.data?.results ?? response.data;
  const data = Array.isArray(raw) ? raw : [];
  return {
    data,
    hasMore: Boolean(response.data?.next),
  };
}

async function fetchRemainingPages(startPage: number): Promise<TimelineTransaction[]> {
  const all: TimelineTransaction[] = [];
  let page = startPage;
  let hasMore = true;

  while (hasMore) {
    const { data, hasMore: next } = await fetchTransactionPage(page);
    all.push(...data);
    hasMore = next;
    page += 1;
  }

  return all;
}

async function loadRemainingInBackground(startPage: number) {
  if (backgroundFetchPromise) {
    return backgroundFetchPromise;
  }

  backgroundFetchPromise = (async () => {
    store.isLoadingMore = true;
    notify();

    try {
      const remaining = await fetchRemainingPages(startPage);
      if (remaining.length > 0) {
        store.transactions = sortTransactions([...store.transactions, ...remaining]);
      }
    } catch (error) {
      console.error('Background transaction pagination failed', error);
    } finally {
      store.isLoadingMore = false;
      notify();
      backgroundFetchPromise = null;
    }
  })();

  return backgroundFetchPromise;
}

async function fetchTransactions() {
  const hasCachedData = store.transactions.length > 0;

  if (hasCachedData) {
    store.isRefreshing = true;
  } else {
    store.isInitialLoading = true;
  }
  store.error = null;
  notify();

  try {
    const { data: firstPage, hasMore } = await fetchTransactionPage(1);
    store.transactions = sortTransactions(firstPage);
    notify();

    if (hasMore) {
      void loadRemainingInBackground(2);
    }
  } catch (error) {
    console.error('Transaction fetch failed', error);
    store.error = 'moves could not load yet';
  } finally {
    store.isInitialLoading = false;
    store.isRefreshing = false;
    notify();
  }
}

function requestFetch() {
  if (fetchPromise) {
    return fetchPromise;
  }

  fetchPromise = fetchTransactions().finally(() => {
    fetchPromise = null;
  });

  return fetchPromise;
}

export function resetTransactionsCache() {
  store.transactions = [];
  store.error = null;
  store.isInitialLoading = false;
  store.isLoadingMore = false;
  store.isRefreshing = false;
  store.lastImportSummary = null;
  store.historyUpdatedAt = null;
  shouldForceFetch = true;
  fetchPromise = null;
  backgroundFetchPromise = null;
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

    if (shouldForceFetch || (!store.isInitialLoading && store.transactions.length === 0 && !fetchPromise)) {
      shouldForceFetch = false;
      void requestFetch();
    }

    return () => {
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(async () => {
    await requestFetch();
  }, []);

  return {
    transactions: store.transactions,
    /** @deprecated Prefer isInitialLoading — kept for callers that only need first-load state. */
    isLoading: store.isInitialLoading,
    isInitialLoading: store.isInitialLoading,
    isLoadingMore: store.isLoadingMore,
    isRefreshing: store.isRefreshing,
    error: store.error,
    lastImportSummary: store.lastImportSummary,
    historyUpdatedAt: store.historyUpdatedAt,
    refresh,
    clearImportBanner,
  };
}
