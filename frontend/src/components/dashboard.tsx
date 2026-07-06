/**
 * Dashboard - Behavioral Mirror for Money Awareness
 * Updated with: Bottom navigation, Today's spend card, Proper transaction feed
 */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '@/lib/api';
import { logout } from '@/lib/auth-utils';
import { calculateStreakDays } from '@/lib/streak-utils';
import {
  resetTransactionsCache,
  useTransactions,
  type SharedTransaction,
  getBehaviouralCategoryLabel,
  getPaymentChannelLabel,
  isNeedsReview,
  getActiveCategories,
  getTransactionsForToday,
  sortForReviewQueue,
} from '@/lib/use-transactions';
import { ExpenseReviewSheet } from '@/components/review/expense-review-sheet';
import { IncomeReviewSheet } from '@/components/review/income-review-sheet';
import { DirectionReviewSheet } from '@/components/review/direction-review-sheet';
import { aggregateByBehaviouralCategory } from '@/lib/timeline/categories';
import { sumAmounts } from '@/lib/timeline/metrics';
import { filterIncome, filterSpending } from '@/lib/timeline/selectors';
import { QuickLog } from '@/components/quick-log';
import { Pulse } from '@/components/pulse';
import { Predict } from '@/components/predict';
import { Identity } from '@/components/identity';
import { LoadingState } from '@/components/empty-states';
import { colors, typography, spacing, borderRadius, shadows, CATEGORY_ICONS } from '@/lib/theme';
import { getCategoryColor } from '@/lib/category-colors';

type NavTab = 'home' | 'pulse' | 'predict' | 'identity';

interface DashboardProps {
  onLogout?: () => void;
}

interface Transaction {
  id: number;
  description: string;
  amount: number;
  transaction_type: 'spending' | 'income' | 'unknown';
  category: { name: string } | null;
  date: string;
  time?: string | null;
}

interface Category {
  id: number;
  name: string;
  icon?: string;
  color?: string;
  is_active?: boolean;
}

export function Dashboard({ onLogout }: DashboardProps) {
  const { transactions, isInitialLoading, isLoadingMore, isRefreshing, error, refresh, lastImportSummary, historyUpdatedAt, clearImportBanner } = useTransactions();
  const [streak, setStreak] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState<'all' | 'income' | 'spending' | 'needs_review'>('all');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [reviewingTransaction, setReviewingTransaction] = useState<SharedTransaction | null>(null);
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);

  const activeCategories = useMemo(() => getActiveCategories(categories), [categories]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoriesRes = await apiClient.getCategories();
        const categoryData = categoriesRes.data.results || categoriesRes.data;
        setCategories(categoryData);
      } catch (error) {
        console.error('Category load failed', error);
        setCategories([]);
      } finally {
        setCategoriesLoading(false);
      }
    };

    // Fix issue 6: fetch categories as soon as the dashboard mounts so Quick-Log has options on first open.
    void fetchCategories();
  }, []);

  useEffect(() => {
    // Fix issue 8: dashboard streak reads from the shared transaction snapshot used by every tab.
    setStreak(calculateStreakDays(transactions));
  }, [transactions]);

  useEffect(() => {
    if (error) setErrorMessage(error);
  }, [error]);

  const refreshTransactions = async () => {
    try {
      await refresh();
      const categoriesRes = await apiClient.getCategories();
      const categoryData = categoriesRes.data.results || categoriesRes.data;
      setCategories(categoryData);
    } catch (error) {
      console.error('Transaction refresh failed', error);
      setErrorMessage('new moves could not refresh yet');
    }
  };

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
  };

  const openReview = (transaction: SharedTransaction) => {
    setReviewingTransaction(transaction);
  };

  const handleTransactionTap = async (transaction: Transaction) => {
    if (isNeedsReview(transaction)) {
      openReview(transaction);
      return;
    }
    if (!window.confirm('remove this move?')) return;
    try {
      await apiClient.deleteTransaction(transaction.id);
      await refreshTransactions();
    } catch (error) {
      console.error('Delete transaction failed', error);
      setErrorMessage('that move could not be removed yet');
    }
  };

  const handleExpenseReview = async (categoryId: number, spendingType: string) => {
    if (!reviewingTransaction) return;
    setIsReviewSubmitting(true);
    try {
      await apiClient.updateTransaction(reviewingTransaction.id, {
        category: categoryId,
        spending_type: spendingType,
      });
      setReviewingTransaction(null);
      await refreshTransactions();
    } catch (error) {
      console.error('Expense review failed', error);
      setErrorMessage('review could not be saved yet');
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const handleIncomeReview = async (incomeSource: string) => {
    if (!reviewingTransaction) return;
    setIsReviewSubmitting(true);
    try {
      await apiClient.updateTransaction(reviewingTransaction.id, { income_source: incomeSource });
      setReviewingTransaction(null);
      await refreshTransactions();
    } catch (error) {
      console.error('Income review failed', error);
      setErrorMessage('review could not be saved yet');
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const handleDirectionReview = async (transactionType: 'spending' | 'income') => {
    if (!reviewingTransaction) return;
    setIsReviewSubmitting(true);
    try {
      await apiClient.updateTransaction(reviewingTransaction.id, { transaction_type: transactionType });
      const updated = { ...reviewingTransaction, transaction_type: transactionType };
      setReviewingTransaction(updated);
    } catch (error) {
      console.error('Direction review failed', error);
      setErrorMessage('direction could not be saved yet');
      setReviewingTransaction(null);
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    apiClient.clearTokens();
    resetTransactionsCache();
    setCategories([]);
    setCategoriesLoading(true);
    if (onLogout) {
      onLogout();
    }
  };

  const formatTransactionDateTime = (txn: SharedTransaction, options: Intl.DateTimeFormatOptions) => {
    // Fix issue 5: render transaction timestamps in the user's local timezone from backend date/time fields.
    return new Date(`${txn.date}T${txn.time || '00:00:00'}`).toLocaleString(undefined, options);
  };

  // Get today's data via timeline engine
  const todayTransactions = getTransactionsForToday(transactions);
  const todayExpenses = sumAmounts(filterSpending(todayTransactions));
  const todayIncome = sumAmounts(filterIncome(todayTransactions));

  const todayTopCategories = useMemo(() => {
    const categoryTotals = aggregateByBehaviouralCategory(filterSpending(todayTransactions));
    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: todayExpenses > 0 ? (amount / todayExpenses) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);
  }, [todayTransactions, todayExpenses]);

  const needsReviewCount = transactions.filter(isNeedsReview).length;

  const filteredTransactions = sortForReviewQueue(
    transactions.filter(txn => {
    const matchesType =
      transactionFilter === 'all' ||
      transactionFilter === 'needs_review' ||
      txn.transaction_type === transactionFilter;
    const matchesReview =
      transactionFilter !== 'needs_review' || isNeedsReview(txn);
    const query = transactionSearch.trim().toLowerCase();
    const label = getBehaviouralCategoryLabel(txn).toLowerCase();
    const channel = getPaymentChannelLabel(txn).toLowerCase();
    const matchesSearch =
      !query ||
      txn.description.toLowerCase().includes(query) ||
      label.includes(query) ||
      channel.includes(query);
    return matchesType && matchesReview && matchesSearch;
  })
  );

  // Render Home tab (main dashboard)
  const renderHome = () => (
    <div className="w-full pb-32">
      {historyUpdatedAt && lastImportSummary && (
        <div
          style={{
            margin: `${spacing.sm} ${spacing.lg} 0`,
            padding: `${spacing.sm} ${spacing.md}`,
            backgroundColor: colors.accentSurface,
            borderRadius: borderRadius.md,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <span style={{ fontFamily: typography.fontFamily.body, fontSize: 13, color: colors.textPrimary }}>
            historical insights updated after statement import
            {lastImportSummary.matched_existing || lastImportSummary.enriched > 0
              ? ` · ${lastImportSummary.matched_existing ?? lastImportSummary.enriched} matched`
              : ''}
          </span>
          <button
            onClick={clearImportBanner}
            style={{ background: 'none', border: 'none', color: colors.textSecondary, fontSize: 12, cursor: 'pointer' }}
          >
            dismiss
          </button>
        </div>
      )}
      {/* Header */}
      <div style={{ paddingTop: '48px', paddingLeft: spacing.lg, paddingRight: spacing.lg }}>
        <div className="flex items-center justify-between mb-8">
          <h1
            style={{
              fontFamily: typography.fontFamily.brand,
              fontSize: '32px',
              fontWeight: typography.fontWeight.regular,
              color: colors.textPrimary,
            }}
          >
            kiasi
          </h1>
          {/* Streak Badge */}
          <div
            style={{
              backgroundColor: colors.fillPrimary,
              color: colors.textOnPrimary,
              padding: `${spacing.xs} ${spacing.sm}`,
              borderRadius: '20px',
              fontFamily: typography.fontFamily.body,
              fontSize: '13px',
              fontWeight: typography.fontWeight.medium,
              display: 'inline-block',
            }}
          >
            🔥 {streak} days
          </div>
        </div>
        
        {/* Streak Message */}
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '13px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textSecondary,
            fontStyle: 'italic',
            marginBottom: spacing.lg,
          }}
        >
          you're becoming more aware
        </p>
      </div>

      {/* Today's Spend Card */}
      <div
        style={{
          backgroundColor: colors.surfaceDark,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          marginLeft: spacing.lg,
          marginRight: spacing.lg,
          marginBottom: spacing.md,
        }}
      >
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '11px',
            fontWeight: typography.fontWeight.medium,
            letterSpacing: '1px',
            color: colors.textSecondaryOnDark,
            textTransform: 'uppercase',
            marginBottom: spacing.sm,
          }}
        >
          out today
        </p>

        <p
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: '44px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textOnDark,
            marginBottom: spacing.sm,
            lineHeight: 1,
          }}
        >
          {todayExpenses > 0 ? todayExpenses.toFixed(0) : '0'}
        </p>

        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '13px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textSecondaryOnDark,
            marginBottom: spacing.md,
          }}
        >
          {todayExpenses === 0
            ? 'nothing logged yet today'
            : todayTopCategories.length > 0
            ? `${todayTopCategories[0].category} is taking ${todayTopCategories[0].percentage.toFixed(0)}% of today's moves`
            : 'keep tracking'}
        </p>

        {/* Category Bar */}
        {todayExpenses > 0 && todayTopCategories.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: '4px',
              height: '8px',
              borderRadius: '3px',
              overflow: 'hidden',
            }}
          >
            {todayTopCategories.map((cat, idx) => (
              <div
                key={cat.category}
                style={{
                  flex: cat.percentage,
                  backgroundColor: getCategoryColor(cat.category),
                  opacity: [1, 0.7, 0.4][idx],
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Income Display Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: `${spacing.sm} ${spacing.lg}`,
          marginBottom: spacing.md,
        }}
      >
        <div
          style={{
            fontSize: '18px',
            color: colors.accent,
          }}
        >
          ⬇️
        </div>
        <div
          style={{
            flex: 1,
            fontFamily: typography.fontFamily.body,
            fontSize: '13px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textPrimary,
          }}
        >
          money in today
        </div>
        <div
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: '18px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textAmount,
          }}
        >
          {todayIncome > 0 ? todayIncome.toFixed(0) : '0'}
        </div>
      </div>

      {/* Transaction Feed */}
      <div style={{ paddingLeft: spacing.lg, paddingRight: spacing.lg }}>
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '11px',
            fontWeight: typography.fontWeight.regular,
            letterSpacing: '0.8px',
            color: colors.textSecondary,
            textTransform: 'uppercase',
            marginBottom: spacing.sm,
          }}
        >
          today's moves
        </p>

        {isInitialLoading && todayTransactions.length === 0 ? (
          <LoadingState message="Loading moves..." inline />
        ) : todayTransactions.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: spacing.lg,
              backgroundColor: colors.background,
            }}
          >
            <p
              style={{
                fontSize: '40px',
                marginBottom: spacing.sm,
              }}
            >
              🍃
            </p>
            <p
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: '14px',
                color: colors.textSecondary,
                marginBottom: spacing.xs,
              }}
            >
              your moves will show up here
            </p>
            <p
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: '13px',
                fontWeight: typography.fontWeight.regular,
                color: colors.textPrimary,
              }}
            >
              tap + to log your first one
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {todayTransactions.slice(0, 10).map((txn) => (
              <div
                key={txn.id}
                onClick={() => isNeedsReview(txn) && openReview(txn)}
                style={{
                  backgroundColor: colors.surface,
                  border: `1.5px solid ${colors.border}`,
                  boxShadow: shadows.card,
                  borderRadius: borderRadius.lg,
                  padding: `${spacing.sm} ${spacing.md}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing.sm,
                  borderLeft: txn.transaction_type === 'income' ? `3px solid ${colors.accent}` : undefined,
                  cursor: isNeedsReview(txn) ? 'pointer' : 'default',
                }}
              >
                {/* Category Icon Circle */}
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: getCategoryColor(getBehaviouralCategoryLabel(txn)),
                    opacity: 0.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    flexShrink: 0,
                  }}
                >
                  {CATEGORY_ICONS[txn.category?.name || 'Other'] || (txn.mpesa_transaction_type ? '📥' : '📌')}
                </div>

                {/* Transaction Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      fontWeight: typography.fontWeight.medium,
                      color: colors.textPrimary,
                      margin: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {txn.description}
                  </p>
                  <p
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '12px',
                      fontWeight: typography.fontWeight.regular,
                      color: colors.textSecondary,
                      margin: '4px 0 0 0',
                    }}
                  >
                    {getBehaviouralCategoryLabel(txn)}
                    {isNeedsReview(txn)
                      ? txn.transaction_type === 'unknown'
                        ? ' • choose direction'
                        : ' • needs review'
                      : ''}
                    {' • '}
                    {getPaymentChannelLabel(txn)}
                    {' • '}
                    {formatTransactionDateTime(txn, { hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>

                {/* Amount */}
                <p
                  style={{
                    fontFamily: typography.fontFamily.body,
                    fontSize: '15px',
                    fontWeight: typography.fontWeight.medium,
                    color: colors.textAmount,
                    margin: 0,
                    flexShrink: 0,
                  }}
                >
                  {txn.transaction_type === 'income' ? '+' : txn.transaction_type === 'unknown' ? '' : '−'}{Number(txn.amount).toFixed(0)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* See All Link */}
        {transactions.length > 0 && (
          <p
            onClick={() => setShowAllTransactions(true)}
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: '13px',
              color: colors.textPrimary,
              textDecoration: 'underline',
              textDecorationColor: colors.accent,
              textAlign: 'right',
              marginTop: spacing.md,
              marginRight: spacing.lg,
              cursor: 'pointer',
            }}
          >
            see all moves →
          </p>
        )}
      </div>
    </div>
  );

  const renderAllTransactions = () => (
    <div style={{ padding: `${spacing.xl} ${spacing.lg} 120px` }}>
      <button
        onClick={() => setShowAllTransactions(false)}
        style={{
          minHeight: '48px',
          backgroundColor: 'transparent',
          color: colors.textSecondary,
          fontFamily: typography.fontFamily.body,
          fontSize: '14px',
          border: 'none',
          marginBottom: spacing.md,
        }}
      >
        back
      </button>
      <p
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: '11px',
          fontWeight: typography.fontWeight.regular,
          letterSpacing: '0.8px',
          color: colors.textSecondary,
          textTransform: 'uppercase',
          marginBottom: spacing.sm,
        }}
      >
        all moves
      </p>
      <input
        value={transactionSearch}
        onChange={event => setTransactionSearch(event.target.value)}
        placeholder="search moves"
        aria-label="Search transactions"
        style={{
          width: '100%',
          height: '48px',
          backgroundColor: colors.surfaceInset,
          border: `1.5px solid ${colors.border}`,
          borderRadius: borderRadius.md,
          marginBottom: spacing.sm,
        }}
      />
      <div style={{ display: 'flex', gap: spacing.xs, marginBottom: spacing.md, flexWrap: 'wrap' }}>
        {(['all', 'spending', 'income'] as const).map(filter => (
          <button
            key={filter}
            onClick={() => setTransactionFilter(filter)}
            style={{
              minHeight: '48px',
              padding: `0 ${spacing.sm}`,
              borderRadius: borderRadius.chip,
              backgroundColor: transactionFilter === filter ? colors.fillPrimary : colors.fillSecondary,
              color: transactionFilter === filter ? colors.textOnPrimary : colors.textOnSecondary,
              border: transactionFilter === filter ? 'none' : `1.5px solid ${colors.border}`,
              fontFamily: typography.fontFamily.body,
              fontSize: '13px',
            }}
          >
            {filter === 'spending' ? 'expense' : filter}
          </button>
        ))}
        {needsReviewCount > 0 && (
          <button
            onClick={() => setTransactionFilter('needs_review')}
            style={{
              minHeight: '48px',
              padding: `0 ${spacing.sm}`,
              borderRadius: borderRadius.chip,
              backgroundColor: transactionFilter === 'needs_review' ? colors.accent : colors.fillSecondary,
              color: colors.textPrimary,
              border: transactionFilter === 'needs_review' ? 'none' : `1.5px solid ${colors.border}`,
              fontFamily: typography.fontFamily.body,
              fontSize: '13px',
            }}
          >
            needs review ({needsReviewCount})
          </button>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        {isInitialLoading && filteredTransactions.length === 0 ? (
          <LoadingState message="Loading moves..." inline />
        ) : (
          filteredTransactions.map(txn => (
          <button
            key={txn.id}
            onClick={() => handleTransactionTap(txn)}
            style={{
              minHeight: '56px',
              textAlign: 'left',
              backgroundColor: colors.surface,
              border: `1.5px solid ${colors.border}`,
              boxShadow: shadows.card,
              borderRadius: borderRadius.lg,
              padding: spacing.sm,
              color: colors.textPrimary,
              fontFamily: typography.fontFamily.body,
            }}
          >
            <span style={{ display: 'block', fontSize: '14px', fontWeight: typography.fontWeight.medium }}>
              {txn.description}
            </span>
            <span style={{ display: 'block', fontSize: '12px', color: colors.textSecondary, fontWeight: typography.fontWeight.regular }}>
              {getBehaviouralCategoryLabel(txn)}
              {isNeedsReview(txn)
                ? txn.transaction_type === 'unknown'
                  ? ' · tap to choose direction'
                  : txn.transaction_type === 'income'
                    ? ' · tap to assign source'
                    : ' · tap to review'
                : ' · tap to remove'}
              {' · '}
              {formatTransactionDateTime(txn, { month: 'short', day: 'numeric' })}
              {' · '}
              {txn.transaction_type === 'income' ? '+' : '-'}
              {Number(txn.amount).toFixed(0)}
            </span>
          </button>
        ))
        )}
      </div>
    </div>
  );

  return (
    <div style={{ backgroundColor: colors.background, minHeight: '100vh' }}>
      {/* Main Content */}
      {errorMessage && (
        <p style={{
          color: colors.statusError,
          backgroundColor: colors.statusErrorSurface,
          padding: spacing.sm,
          textAlign: 'center',
          margin: spacing.sm,
          borderRadius: borderRadius.md,
        }}>
          {errorMessage}
        </p>
      )}
      {error && !errorMessage && (
        <p style={{
          color: colors.statusError,
          backgroundColor: colors.statusErrorSurface,
          padding: spacing.sm,
          textAlign: 'center',
          margin: spacing.sm,
          borderRadius: borderRadius.md,
        }}>
          {error}
          <button
            onClick={() => void refresh()}
            style={{
              marginLeft: spacing.sm,
              background: 'none',
              border: 'none',
              color: colors.textPrimary,
              textDecoration: 'underline',
              cursor: 'pointer',
              fontFamily: typography.fontFamily.body,
              fontSize: '13px',
            }}
          >
            retry
          </button>
        </p>
      )}
      {(isLoadingMore || isRefreshing) && (
        <p style={{
          textAlign: 'center',
          padding: spacing.xs,
          margin: 0,
          fontFamily: typography.fontFamily.body,
          fontSize: '12px',
          color: colors.textSecondary,
        }}>
          {isRefreshing ? 'refreshing…' : 'loading more history…'}
        </p>
      )}
      {activeTab === 'home' && (showAllTransactions ? renderAllTransactions() : renderHome())}
      {activeTab === 'pulse' && <Pulse transactions={transactions} />}
      {activeTab === 'predict' && <Predict transactions={transactions} />}
      {activeTab === 'identity' && (
        <Identity transactions={transactions} onRefresh={refreshTransactions} onLogout={handleLogout} />
      )}

      {/* FAB Button */}
      <button
        onClick={() => setShowQuickLog(true)}
        aria-label="Quick log transaction"
        className="fixed transition-all active:scale-95"
        style={{
          bottom: 'calc(88px + env(safe-area-inset-bottom, 0px))',
          right: '24px',
          width: '56px',
          height: '56px',
          minHeight: '56px',
          minWidth: '56px',
          borderRadius: '50%',
          backgroundColor: colors.fillPrimary,
          color: colors.textOnPrimary,
          border: 'none',
          fontSize: '24px',
          fontWeight: typography.fontWeight.regular,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: shadows.elevated,
        }}
        title="Quick log transaction"
      >
        +
      </button>

      {/* Bottom Navigation */}
      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 'calc(64px + env(safe-area-inset-bottom, 0px))',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          backgroundColor: colors.background,
          borderTop: `1.5px solid ${colors.divider}`,
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
        }}
      >
        {[
          { id: 'home' as NavTab, label: 'Home', icon: '🏠' },
          { id: 'pulse' as NavTab, label: 'Pulse', icon: '📊' },
          { id: 'predict' as NavTab, label: 'Predict', icon: '🔮' },
          { id: 'identity' as NavTab, label: 'Identity', icon: '👤' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            aria-label={tab.label}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 16px',
              position: 'relative',
              minHeight: '64px',
              minWidth: '64px',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontSize: '20px',
                color: activeTab === tab.id ? colors.textPrimary : colors.textSecondary,
              }}
            >
              {tab.icon}
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: '11px',
                fontWeight: typography.fontWeight.medium,
                color: activeTab === tab.id ? colors.textPrimary : colors.textSecondary,
              }}
            >
              {tab.label}
            </span>
            {/* Active indicator dot */}
            {activeTab === tab.id && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '-8px',
                  width: '3px',
                  height: '3px',
                  borderRadius: '50%',
                  backgroundColor: colors.accent,
                }}
              />
            )}
          </button>
        ))}
      </nav>

      {/* Quick-Log Modal */}
      <QuickLog
        isOpen={showQuickLog}
        onClose={() => setShowQuickLog(false)}
        onSuccess={refreshTransactions}
        categories={activeCategories}
        categoriesLoading={categoriesLoading}
      />

      {reviewingTransaction?.transaction_type === 'unknown' && (
        <DirectionReviewSheet
          description={reviewingTransaction.description}
          amount={Number(reviewingTransaction.amount)}
          onClose={() => !isReviewSubmitting && setReviewingTransaction(null)}
          onSubmit={handleDirectionReview}
        />
      )}
      {reviewingTransaction?.transaction_type === 'spending' && (
        <ExpenseReviewSheet
          description={reviewingTransaction.description}
          amount={Number(reviewingTransaction.amount)}
          categories={activeCategories}
          onClose={() => !isReviewSubmitting && setReviewingTransaction(null)}
          onSubmit={handleExpenseReview}
        />
      )}
      {reviewingTransaction?.transaction_type === 'income' && (
        <IncomeReviewSheet
          description={reviewingTransaction.description}
          amount={Number(reviewingTransaction.amount)}
          onClose={() => !isReviewSubmitting && setReviewingTransaction(null)}
          onSubmit={handleIncomeReview}
        />
      )}
    </div>
  );
}
