import type { TimelineTransaction } from './types';
import { EXPENSE_CATEGORY_NAMES, isBehaviourComplete } from './behaviour';

export function isNeedsReview(txn: TimelineTransaction): boolean {
  if (txn.lifecycle_status) {
    return txn.lifecycle_status === 'needs_review';
  }
  const isImport = txn.source === 'statement' || txn.source === 'mpesa_csv';
  return Boolean(isImport && !isBehaviourComplete(txn));
}

export function getNeedsReviewCount(transactions: TimelineTransaction[]): number {
  return transactions.filter(isNeedsReview).length;
}

export function getActiveCategories<T extends { name: string; is_active?: boolean }>(
  categories: T[]
): T[] {
  return categories.filter(
    (c) => c.is_active !== false && EXPENSE_CATEGORY_NAMES.includes(c.name)
  );
}

/** @deprecated Use isNeedsReview */
export const transactionNeedsReview = isNeedsReview;
