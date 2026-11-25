'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, ChevronRight, Clock, Lock, LogOut, Trash2 } from 'lucide-react';
import { colors, typography, borderRadius, shadows, spacing } from '@/lib/theme';
import { Button, Card, CountUp, EASE, Eyebrow, Glyph, PageHeader, SectionHeader, Stagger, StaggerItem } from '@/components/ui';
import { ReviewSheetShell } from '@/components/review/review-sheet-shell';
import { apiClient } from '@/lib/api';
import { calculateStreakDays } from '@/lib/streak-utils';
import {
  useTransactions,
  isNeedsReview,
  getIdentityInsights,
  getPredictStage,
  type SharedTransaction,
} from '@/lib/use-transactions';

interface IdentityProps {
  transactions?: SharedTransaction[];
  onRefresh?: () => void;
  onLogout?: () => void;
}

export function Identity({ transactions: transactionsProp, onRefresh, onLogout }: IdentityProps) {
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('19:00');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearDataError, setClearDataError] = useState('');
  const { transactions: sharedTransactions, refresh } = useTransactions();
  const transactions = transactionsProp || sharedTransactions;
  const refreshTransactions = onRefresh || refresh;

  const predictStage = useMemo(() => getPredictStage(transactions), [transactions]);
  const { identityLabel, growth, milestones } = useMemo(
    () => getIdentityInsights(transactions, predictStage),
    [transactions, predictStage]
  );
  const needsReviewCount = useMemo(
    () => transactions.filter(isNeedsReview).length,
    [transactions]
  );

  useEffect(() => {
    try {
      const storedReminderEnabled = localStorage.getItem('kiasi_reminder_enabled');
      const storedReminderTime = localStorage.getItem('kiasi_reminder_time');

      if (storedReminderEnabled !== null) {
        setRemindersEnabled(storedReminderEnabled === 'true');
      }

      if (storedReminderTime) {
        setReminderTime(storedReminderTime);
      }
    } catch (error) {
      console.error('Reminder preferences could not be read', error);
    }
  }, []);

  const growthMetrics = growth;
  const milestoneList = milestones;

  // Handle clear all data
  const handleClearData = async () => {
    try {
      await apiClient.clearTransactions();
      setShowClearConfirm(false);
      setClearDataError('');
      refreshTransactions();
    } catch (error) {
      console.error('Clear data failed', error);
      setClearDataError('Something went wrong. Your data was not cleared.');
    }
  };

  const handleReminderToggle = () => {
    const nextValue = !remindersEnabled;
    setRemindersEnabled(nextValue);
    try {
      localStorage.setItem('kiasi_reminder_enabled', String(nextValue));
    } catch (error) {
      console.error('Reminder preference could not be saved', error);
    }
  };

  const handleReminderTimeChange = (value: string) => {
    setReminderTime(value);
    try {
      localStorage.setItem('kiasi_reminder_time', value);
    } catch (error) {
      console.error('Reminder time could not be saved', error);
    }
  };

  const compareRow = (label: string, then: string | null | undefined, now: string | null | undefined) =>
    now ? (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr) 20px minmax(0, 1fr)',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 0',
          borderTop: `1px solid ${colors.divider}`,
          fontSize: '14px',
        }}
      >
        <span style={{ color: colors.textSecondary }}>{label}</span>
        <span style={{ color: colors.textSecondary, textTransform: 'capitalize' }}>{then || 'None'}</span>
        <ArrowRight size={14} color={colors.textMuted} aria-hidden />
        <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{now}</span>
      </div>
    ) : null;

  const settingRow = (icon: ReactNode, label: string, control: ReactNode, onClick?: () => void, tone: 'default' | 'danger' = 'default') => (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? e => (e.key === 'Enter' || e.key === ' ') && onClick() : undefined}
      className={onClick ? 'k-row' : undefined}
      style={{
        minHeight: 56,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '0 16px',
        borderTop: `1px solid ${colors.divider}`,
        color: tone === 'danger' ? colors.statusError : colors.textPrimary,
      }}
    >
      <span style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: colors.fillSecondary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {icon}
      </span>
      <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{label}</span>
      {control}
    </div>
  );

  const unlocked = milestoneList.filter(m => m.unlocked).length;

  return (
    <div>
      <PageHeader title="Profile" subtitle={identityLabel} />

      <div className="grid grid-cols-1 lg:grid-cols-3" style={{ gap: spacing.sm }}>
        <Card tone="dark" padding="24px">
          <Eyebrow onDark>Tracking streak</Eyebrow>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 14 }}>
            <span style={{ fontSize: 52, fontWeight: 600, lineHeight: 1, color: colors.textOnDark, letterSpacing: '-0.02em' }}>
              <CountUp value={calculateStreakDays(transactions)} />
            </span>
            <span style={{ fontSize: 15, color: colors.textSecondaryOnDark }}>days</span>
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 22, paddingTop: 16, borderTop: '1px solid rgba(191, 207, 187, 0.12)' }}>
            <div>
              <p style={{ fontSize: 20, fontWeight: 600, color: colors.textOnDark }}>{transactions.length}</p>
              <p style={{ fontSize: 12, color: colors.textSecondaryOnDark }}>moves logged</p>
            </div>
            <div>
              <p style={{ fontSize: 20, fontWeight: 600, color: colors.textOnDark }}>
                {unlocked}/{milestoneList.length}
              </p>
              <p style={{ fontSize: 12, color: colors.textSecondaryOnDark }}>milestones</p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2" padding="20px">
          <SectionHeader title="How you've changed" action={<span style={{ fontSize: 12, color: colors.textMuted }}>First weeks vs now</span>} />
          {!growthMetrics.hasEnoughData ? (
            <p style={{ fontSize: 14, color: colors.textSecondary, padding: '8px 0' }}>Keep logging. A comparison appears after a few weeks of history.</p>
          ) : (
            <div>
              {compareRow('Moves logged per day', String(growthMetrics.avgPerDayThen), String(growthMetrics.avgPerDay))}
              {compareRow('Top category', growthMetrics.topCategoryThen, growthMetrics.topCategoryNow)}
              {compareRow('Most common feeling', growthMetrics.topMoodThen, growthMetrics.topMoodNow)}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-3" padding="20px">
          <SectionHeader title="Milestones" action={<span style={{ fontSize: 12, color: colors.textMuted }}>{unlocked} unlocked</span>} />
          <Stagger className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" style={{ gap: 10 }}>
            {milestoneList.map(m => (
              <StaggerItem
                key={m.id}
                style={{
                  padding: 14,
                  borderRadius: borderRadius.md,
                  border: `1px solid ${m.unlocked ? colors.borderStrong : colors.border}`,
                  backgroundColor: m.unlocked ? colors.surfaceElevated : 'transparent',
                  opacity: m.unlocked ? 1 : 0.6,
                  minHeight: 104,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      backgroundColor: m.unlocked ? colors.accentSurface : colors.fillSecondary,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Glyph name={m.icon} size={16} />
                  </span>
                  {!m.unlocked && <Lock size={14} color={colors.textMuted} aria-label="Locked" />}
                </div>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, textTransform: 'capitalize' }}>{m.label}</p>
                  <p style={{ fontSize: 12, color: colors.textSecondary }}>{m.subLabel}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </Card>

        {needsReviewCount > 0 && (
          <Card padding="18px 20px">
            <p style={{ fontSize: 15, fontWeight: 600 }}>
              {needsReviewCount} imported move{needsReviewCount === 1 ? '' : 's'} to review
            </p>
            <p style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
              Open a move from Overview or All moves to give it a category.
            </p>
          </Card>
        )}

        <Card className={needsReviewCount > 0 ? 'lg:col-span-2' : 'lg:col-span-3'} padding="16px 0 0">
          <div style={{ padding: '0 16px 12px' }}>
            <SectionHeader title="Settings" style={{ marginBottom: 0 }} />
          </div>
          {settingRow(
            <Bell size={16} aria-hidden />,
            'Daily reminder',
            <button
              type="button"
              role="switch"
              aria-checked={remindersEnabled}
              aria-label="Daily reminder"
              onClick={handleReminderToggle}
              style={{
                width: 44,
                height: 26,
                padding: 3,
                border: 'none',
                borderRadius: 13,
                backgroundColor: remindersEnabled ? colors.fillPrimary : colors.fillDisabled,
                display: 'flex',
                justifyContent: remindersEnabled ? 'flex-end' : 'flex-start',
                transition: 'background-color 200ms ease',
                flexShrink: 0,
              }}
            >
              <motion.span layout transition={{ duration: 0.2, ease: EASE }} style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surfaceElevated, boxShadow: shadows.card }} />
            </button>
          )}
          {settingRow(
            <Clock size={16} aria-hidden />,
            'Reminder time',
            <input
              type="time"
              value={reminderTime}
              onChange={event => handleReminderTimeChange(event.target.value)}
              aria-label="Reminder time"
              disabled={!remindersEnabled}
              style={{
                width: 110,
                height: 36,
                padding: '0 10px',
                backgroundColor: colors.surfaceElevated,
                border: `1px solid ${colors.borderStrong}`,
                borderRadius: 9,
                fontFamily: typography.fontFamily.body,
                fontSize: 13,
                color: colors.textPrimary,
              }}
            />
          )}
          {settingRow(
            <Trash2 size={16} aria-hidden />,
            'Clear all data',
            <ChevronRight size={16} color={colors.textMuted} aria-hidden />,
            () => {
              setClearDataError('');
              setShowClearConfirm(true);
            },
            'danger'
          )}
          {settingRow(<LogOut size={16} aria-hidden />, 'Log out', <ChevronRight size={16} color={colors.textMuted} aria-hidden />, () => onLogout && onLogout())}
        </Card>
      </div>

      {showClearConfirm && (
        <ReviewSheetShell
          title="Remove all your moves?"
          subtitle="Every transaction on this account will be deleted. This can't be undone."
          onClose={() => setShowClearConfirm(false)}
          isSubmitting={false}
        >
          {clearDataError && <p style={{ fontSize: 13, color: colors.statusError, marginBottom: 16 }}>{clearDataError}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Button variant="secondary" onClick={() => setShowClearConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={handleClearData} style={{ backgroundColor: colors.statusError, color: colors.surfaceElevated }}>
              Remove everything
            </Button>
          </div>
        </ReviewSheetShell>
      )}
    </div>
  );
}
