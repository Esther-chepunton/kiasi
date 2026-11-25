/**
 * Dashboard - Behavioral Mirror for Money Awareness
 * Updated with: Bottom navigation, Today's spend card, Proper transaction feed
 */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChartPie,
  Flame,
  House,
  LogOut,
  Plus,
  Search,
  TrendingUp,
  UserRound,
  X,
} from 'lucide-react';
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
import { colors, spacing, borderRadius, shadows } from '@/lib/theme';
import { Button, Card, CategoryIcon, EASE, Eyebrow, Money, SectionHeader, Skeleton, Stagger, StaggerItem } from '@/components/ui';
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
  const reduceMotion = useReducedMotion();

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
    // Statement imports carry no time of day, so never show a made-up "12:00 AM".
    if (!txn.time && options.hour) {
      return txn.date === new Date().toISOString().slice(0, 10) ? 'Today' : new Date(`${txn.date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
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

  // ---------------------------------------------------------------------------
  // Month figures for the overview cards
  // ---------------------------------------------------------------------------
  const monthKey = new Date().toISOString().slice(0, 7);
  const monthTransactions = transactions.filter(txn => txn.date.startsWith(monthKey));
  const monthSpending = sumAmounts(filterSpending(monthTransactions));
  const monthIncome = sumAmounts(filterIncome(monthTransactions));
  const monthTopCategories = useMemo(() => {
    const totals = aggregateByBehaviouralCategory(filterSpending(monthTransactions));
    return Object.entries(totals)
      .map(([category, amount]) => ({ category, amount, share: monthSpending > 0 ? amount / monthSpending : 0 }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, monthSpending]);
  const recentTransactions = transactions.slice(0, 8);
  const monthLabel = new Date().toLocaleString(undefined, { month: 'long' });

  const renderTransactionRow = (txn: SharedTransaction, onSelect: () => void, dateFormat: Intl.DateTimeFormatOptions) => {
    const review = isNeedsReview(txn);
    const income = txn.transaction_type === 'income';
    return (
      <button
        type="button"
        onClick={onSelect}
        className="k-row"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 14px',
          border: 'none',
          borderRadius: borderRadius.md,
          backgroundColor: 'transparent',
          textAlign: 'left',
          color: colors.textPrimary,
        }}
      >
        <CategoryIcon name={txn.category?.name || getBehaviouralCategoryLabel(txn)} income={income} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: '14px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {txn.description}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: colors.textSecondary, marginTop: '2px', flexWrap: 'wrap' }}>
            <span>{getBehaviouralCategoryLabel(txn)}</span>
            <span aria-hidden>·</span>
            <span>{getPaymentChannelLabel(txn)}</span>
            <span aria-hidden>·</span>
            <span>{formatTransactionDateTime(txn, dateFormat)}</span>
            {review && (
              <span
                style={{
                  marginLeft: '2px',
                  padding: '1px 8px',
                  borderRadius: borderRadius.pill,
                  backgroundColor: colors.statusWarningSurface,
                  color: colors.statusWarning,
                  fontSize: '11px',
                  fontWeight: 500,
                }}
              >
                {txn.transaction_type === 'unknown' ? 'choose direction' : 'needs review'}
              </span>
            )}
          </span>
        </span>
        <Money
          value={Number(txn.amount)}
          sign={income ? '+' : txn.transaction_type === 'unknown' ? '' : '-'}
          currency={false}
          size={15}
          color={income ? '#2F6B47' : colors.textPrimary}
        />
      </button>
    );
  };

  const renderHome = () => (
    <div>
      {historyUpdatedAt && lastImportSummary && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginBottom: spacing.sm,
            padding: '12px 16px',
            backgroundColor: colors.accentSurface,
            border: `1px solid ${colors.border}`,
            borderRadius: borderRadius.md,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: spacing.sm,
            fontSize: '13px',
          }}
        >
          <span>
            Statement imported. Insights now include your history
            {lastImportSummary.matched_existing || lastImportSummary.enriched > 0
              ? ` (${lastImportSummary.matched_existing ?? lastImportSummary.enriched} matched existing moves)`
              : ''}
            .
          </span>
          <button type="button" onClick={clearImportBanner} aria-label="Dismiss" style={{ background: 'none', border: 'none', color: colors.textSecondary, display: 'flex' }}>
            <X size={16} />
          </button>
        </motion.div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.md }}>
        <div>
          <Eyebrow>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</Eyebrow>
          <h1 style={{ fontSize: '28px', fontWeight: 600, marginTop: '6px', lineHeight: 1.15 }}>Overview</h1>
        </div>
        <div
          title="Days in a row with at least one logged move"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: borderRadius.pill,
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            boxShadow: shadows.card,
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <Flame size={15} strokeWidth={2} color={colors.statusWarning} aria-hidden />
          {streak}-day streak
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3" style={{ gap: spacing.sm }}>
        {/* Today */}
        <Card tone="dark" className="lg:col-span-2" padding="24px">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm }}>
            <Eyebrow onDark>Spent today</Eyebrow>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: colors.textSecondaryOnDark }}>
              <ArrowDownLeft size={15} aria-hidden /> In today <Money value={todayIncome} size={13} currency={false} color={colors.textOnDark} />
            </span>
          </div>
          <div style={{ margin: '14px 0 10px', color: colors.textOnDark }}>
            <Money value={todayExpenses} size={44} weight={600} countUp />
          </div>
          <p style={{ fontSize: '14px', color: colors.textSecondaryOnDark, marginBottom: '18px' }}>
            {todayExpenses === 0
              ? 'Nothing spent yet today.'
              : todayTopCategories.length > 0
                ? `${todayTopCategories[0].category} accounts for ${todayTopCategories[0].percentage.toFixed(0)}% of today's spending.`
                : 'Keep tracking.'}
          </p>
          {todayExpenses > 0 && todayTopCategories.length > 0 && (
            <>
              <div style={{ display: 'flex', gap: '3px', height: '8px', borderRadius: '4px', overflow: 'hidden', backgroundColor: 'rgba(191, 207, 187, 0.12)' }}>
                {todayTopCategories.map((cat, idx) => (
                  <motion.div
                    key={cat.category}
                    initial={reduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6, delay: 0.15 + idx * 0.08, ease: EASE }}
                    style={{ flex: cat.percentage, transformOrigin: 'left', backgroundColor: getCategoryColor(cat.category), opacity: [1, 0.75, 0.5][idx] }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: spacing.sm, marginTop: '12px', flexWrap: 'wrap' }}>
                {todayTopCategories.map(cat => (
                  <span key={cat.category} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: colors.textSecondaryOnDark }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: getCategoryColor(cat.category) }} />
                    {cat.category} {cat.percentage.toFixed(0)}%
                  </span>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* This month */}
        <Card padding="24px">
          <Eyebrow>{monthLabel} so far</Eyebrow>
          <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: colors.textSecondary }}>
                <ArrowDownLeft size={16} aria-hidden /> Money in
              </span>
              <Money value={monthIncome} size={17} weight={600} countUp />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: colors.textSecondary }}>
                <ArrowUpRight size={16} aria-hidden /> Money out
              </span>
              <Money value={monthSpending} size={17} weight={600} countUp />
            </div>
            <div style={{ height: 1, backgroundColor: colors.divider }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: '14px', fontWeight: 500 }}>Net</span>
              <Money
                value={Math.abs(monthIncome - monthSpending)}
                sign={monthIncome - monthSpending >= 0 ? '+' : '-'}
                size={20}
                weight={600}
                color={monthIncome - monthSpending >= 0 ? '#2F6B47' : colors.statusError}
              />
            </div>
          </div>
        </Card>

        {/* Recent moves */}
        <Card className="lg:col-span-2" padding="20px 10px 12px">
          <div style={{ padding: '0 10px' }}>
            <SectionHeader
              title="Recent moves"
              action={
                transactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTransactions(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', fontSize: '13px', fontWeight: 500, color: colors.textPrimary }}
                  >
                    All moves <ArrowRight size={14} aria-hidden />
                  </button>
                )
              }
            />
          </div>
          {isInitialLoading && transactions.length === 0 ? (
            <div style={{ display: 'grid', gap: '12px', padding: '6px 14px 12px' }}>
              {[0, 1, 2, 3].map(i => (
                <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <Skeleton width={36} height={36} />
                  <div style={{ flex: 1, display: 'grid', gap: '6px' }}>
                    <Skeleton height={12} width="60%" />
                    <Skeleton height={10} width="35%" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 16px' }}>
              <p style={{ fontSize: '14px', fontWeight: 500 }}>No moves yet</p>
              <p style={{ fontSize: '13px', color: colors.textSecondary, marginTop: '4px' }}>
                Log a transaction or import an M-Pesa statement to get started.
              </p>
            </div>
          ) : (
            <Stagger delay={0.1}>
              {recentTransactions.slice(0, 8).map(txn => (
                <StaggerItem key={txn.id}>
                  {renderTransactionRow(txn, () => isNeedsReview(txn) && openReview(txn), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </Card>

        {/* Where it went + review */}
        <div style={{ display: 'grid', gap: spacing.sm, alignContent: 'start' }}>
          {needsReviewCount > 0 && (
            <Card padding="18px 20px" interactive onClick={() => { setTransactionFilter('needs_review'); setShowAllTransactions(true); }} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <div>
                  <p style={{ fontSize: '15px', fontWeight: 600 }}>{needsReviewCount} to review</p>
                  <p style={{ fontSize: '13px', color: colors.textSecondary, marginTop: '2px' }}>Imported moves waiting for a category</p>
                </div>
                <ArrowRight size={18} aria-hidden />
              </div>
            </Card>
          )}
          <Card padding="20px">
            <SectionHeader title={`Top categories, ${monthLabel}`} />
            {monthTopCategories.length === 0 ? (
              <p style={{ fontSize: '13px', color: colors.textSecondary }}>Categorised spending will appear here.</p>
            ) : (
              <div style={{ display: 'grid', gap: '14px' }}>
                {monthTopCategories.map((cat, idx) => (
                  <div key={cat.category}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', marginBottom: '6px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 500 }}>
                        <CategoryIcon name={cat.category} size={24} />
                        {cat.category}
                      </span>
                      <Money value={cat.amount} size={13} currency={false} />
                    </div>
                    <div style={{ height: 6, borderRadius: 3, backgroundColor: colors.fillSecondary, overflow: 'hidden' }}>
                      <motion.div
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.6, delay: 0.2 + idx * 0.06, ease: EASE }}
                        style={{ height: '100%', width: `${Math.max(cat.share * 100, 2)}%`, transformOrigin: 'left', backgroundColor: getCategoryColor(cat.category), borderRadius: 3 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );

  const renderAllTransactions = () => (
    <div>
      <button
        type="button"
        onClick={() => setShowAllTransactions(false)}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px', background: 'none', border: 'none', color: colors.textSecondary, fontSize: '14px', marginBottom: '8px' }}
      >
        <ArrowLeft size={16} aria-hidden /> Overview
      </button>
      <h1 style={{ fontSize: '28px', fontWeight: 600, marginBottom: spacing.md }}>All moves</h1>

      <Card padding="16px">
        <div style={{ display: 'flex', gap: spacing.xs, flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
          <label style={{ position: 'relative', flex: '1 1 240px' }}>
            <span className="sr-only">Search transactions</span>
            <Search size={16} aria-hidden style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: colors.textMuted }} />
            <input
              value={transactionSearch}
              onChange={event => setTransactionSearch(event.target.value)}
              placeholder="Search by description, category or channel"
              style={{
                width: '100%',
                height: '42px',
                padding: '0 12px 0 36px',
                backgroundColor: colors.surfaceElevated,
                border: `1px solid ${colors.borderStrong}`,
                borderRadius: borderRadius.md,
                fontSize: '14px',
                color: colors.textPrimary,
              }}
            />
          </label>
          <div role="tablist" aria-label="Filter moves" style={{ display: 'inline-flex', padding: '3px', borderRadius: borderRadius.md, backgroundColor: colors.fillSecondary, gap: '2px' }}>
            {([
              ['all', 'All'],
              ['spending', 'Expenses'],
              ['income', 'Income'],
              ...(needsReviewCount > 0 ? [['needs_review', `Review (${needsReviewCount})`]] : []),
            ] as [typeof transactionFilter, string][]).map(([filter, label]) => (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={transactionFilter === filter}
                onClick={() => setTransactionFilter(filter)}
                style={{
                  position: 'relative',
                  minHeight: '36px',
                  padding: '0 12px',
                  border: 'none',
                  borderRadius: '9px',
                  background: 'none',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: transactionFilter === filter ? colors.textPrimary : colors.textSecondary,
                }}
              >
                {transactionFilter === filter && (
                  <motion.span
                    layoutId="filter-pill"
                    transition={{ duration: 0.25, ease: EASE }}
                    style={{ position: 'absolute', inset: 0, borderRadius: '9px', backgroundColor: colors.surfaceElevated, boxShadow: shadows.card }}
                  />
                )}
                <span style={{ position: 'relative' }}>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <p style={{ fontSize: '12px', color: colors.textMuted, padding: '4px 4px 8px' }}>
          {filteredTransactions.length} moves · select a move to review it, or to remove a reviewed one
        </p>

        {isInitialLoading && filteredTransactions.length === 0 ? (
          <div style={{ display: 'grid', gap: '10px', padding: '8px' }}>
            {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} height={40} />)}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '28px', fontSize: '14px', color: colors.textSecondary }}>No moves match this filter.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {filteredTransactions.slice(0, 300).map(txn => (
              <div key={txn.id} style={{ borderTop: `1px solid ${colors.divider}` }}>
                {renderTransactionRow(txn, () => void handleTransactionTap(txn), { month: 'short', day: 'numeric' })}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );

  const NAV: { id: NavTab; label: string; icon: typeof House }[] = [
    { id: 'home', label: 'Overview', icon: House },
    { id: 'pulse', label: 'Pulse', icon: ChartPie },
    { id: 'predict', label: 'Forecast', icon: TrendingUp },
    { id: 'identity', label: 'Profile', icon: UserRound },
  ];

  const screenKey = activeTab === 'home' && showAllTransactions ? 'all' : activeTab;

  return (
    <div style={{ backgroundColor: colors.background, minHeight: '100vh', color: colors.textPrimary }}>
      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex"
        style={{
          position: 'fixed',
          inset: '0 auto 0 0',
          width: '248px',
          flexDirection: 'column',
          padding: '28px 16px',
          backgroundColor: colors.surfaceDark,
          color: colors.textOnDark,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 10px', marginBottom: '32px' }}>
          <span
            aria-hidden
            style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.accent, color: colors.surfaceDark, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 16 }}
          >
            k
          </span>
          <span style={{ fontSize: '20px', fontWeight: 600, letterSpacing: '-0.01em' }}>kiasi</span>
        </div>

        <Button
          onClick={() => setShowQuickLog(true)}
          block
          style={{ backgroundColor: colors.accent, color: colors.surfaceDark, marginBottom: '24px', boxShadow: 'none' }}
        >
          <Plus size={17} strokeWidth={2.25} aria-hidden /> Log a move
        </Button>

        <nav aria-label="Main" style={{ display: 'grid', gap: '2px' }}>
          {NAV.map(tab => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { handleTabChange(tab.id); setShowAllTransactions(false); }}
                aria-current={active ? 'page' : undefined}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  minHeight: '42px',
                  padding: '0 12px',
                  border: 'none',
                  borderRadius: borderRadius.md,
                  background: 'none',
                  color: active ? colors.textOnDark : colors.textSecondaryOnDark,
                  fontSize: '14px',
                  fontWeight: 500,
                  textAlign: 'left',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="side-active"
                    transition={{ duration: 0.25, ease: EASE }}
                    style={{ position: 'absolute', inset: 0, borderRadius: borderRadius.md, backgroundColor: 'rgba(191, 207, 187, 0.12)' }}
                  />
                )}
                <Icon size={18} strokeWidth={1.75} style={{ position: 'relative' }} aria-hidden />
                <span style={{ position: 'relative' }}>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(191, 207, 187, 0.12)', paddingTop: '16px' }}>
          <button
            type="button"
            onClick={handleLogout}
            style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '40px', padding: '0 12px', border: 'none', background: 'none', color: colors.textSecondaryOnDark, fontSize: '14px' }}
          >
            <LogOut size={17} aria-hidden /> Log out
          </button>
        </div>
      </aside>

      {/* Main column */}
      <main className="lg:pl-[248px]">
        <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '28px 20px 120px' }} className="lg:!px-10 lg:!pt-10">
          {(errorMessage || error) && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
                color: colors.statusError,
                backgroundColor: colors.statusErrorSurface,
                border: `1px solid ${colors.border}`,
                padding: '10px 14px',
                marginBottom: spacing.sm,
                borderRadius: borderRadius.md,
                fontSize: '13px',
              }}
            >
              <span>{errorMessage || error}</span>
              {error && !errorMessage && (
                <button type="button" onClick={() => void refresh()} style={{ background: 'none', border: 'none', color: colors.textPrimary, textDecoration: 'underline', fontSize: '13px' }}>
                  Retry
                </button>
              )}
            </div>
          )}
          {(isLoadingMore || isRefreshing) && (
            <p style={{ fontSize: '12px', color: colors.textSecondary, marginBottom: spacing.xs }}>
              {isRefreshing ? 'Refreshing…' : 'Loading more history…'}
            </p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={screenKey}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {activeTab === 'home' && (showAllTransactions ? renderAllTransactions() : renderHome())}
              {activeTab === 'pulse' && <Pulse transactions={transactions} />}
              {activeTab === 'predict' && <Predict transactions={transactions} />}
              {activeTab === 'identity' && (
                <Identity transactions={transactions} onRefresh={refreshTransactions} onLogout={handleLogout} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Phone: floating log button */}
      <motion.button
        type="button"
        onClick={() => setShowQuickLog(true)}
        aria-label="Log a move"
        whileTap={reduceMotion ? undefined : { scale: 0.94 }}
        className="lg:!hidden"
        style={{
          position: 'fixed',
          bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
          right: '20px',
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          backgroundColor: colors.fillPrimary,
          color: colors.textOnPrimary,
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: shadows.elevated,
          zIndex: 30,
        }}
      >
        <Plus size={24} strokeWidth={2} aria-hidden />
      </motion.button>

      {/* Phone: bottom navigation */}
      <nav
        aria-label="Main"
        className="lg:!hidden"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 'calc(68px + env(safe-area-inset-bottom, 0px))',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          backgroundColor: colors.surface,
          borderTop: `1px solid ${colors.border}`,
          boxShadow: '0 -4px 16px rgba(52, 76, 61, 0.06)',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          zIndex: 20,
        }}
      >
        {NAV.map(tab => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { handleTabChange(tab.id); setShowAllTransactions(false); }}
              aria-current={active ? 'page' : undefined}
              style={{
                position: 'relative',
                background: 'none',
                border: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                minWidth: '72px',
                minHeight: '56px',
                color: active ? colors.textPrimary : colors.textMuted,
              }}
            >
              {active && (
                <motion.span
                  layoutId="bottom-active"
                  transition={{ duration: 0.25, ease: EASE }}
                  style={{ position: 'absolute', top: 6, width: 48, height: 28, borderRadius: 14, backgroundColor: colors.accentSurface }}
                />
              )}
              <Icon size={20} strokeWidth={active ? 2 : 1.75} style={{ position: 'relative', marginTop: 4 }} aria-hidden />
              <span style={{ position: 'relative', fontSize: '11px', fontWeight: active ? 600 : 500 }}>{tab.label}</span>
            </button>
          );
        })}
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
