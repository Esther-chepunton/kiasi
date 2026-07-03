'use client';

import { useEffect, useMemo, useState } from 'react';
import { colors, typography, borderRadius, shadows } from '@/lib/theme';
import { apiClient } from '@/lib/api';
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
  const { streak, identityLabel, growth, milestones } = useMemo(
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
      setClearDataError('something went wrong — your data was not cleared');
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

  return (
    <div style={{ backgroundColor: colors.background, minHeight: '100vh', paddingBottom: 100 }}>
      {/* TOP HERO SECTION */}
      <div
        style={{
          backgroundColor: colors.surfaceDark,
          borderRadius: '0 0 32px 32px',
          padding: '56px 24px 32px',
        }}
      >
        <div
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: 32,
            fontWeight: 400,
            color: colors.textOnDark,
            letterSpacing: 0,
            marginBottom: 6,
          }}
        >
          identity
        </div>

        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 15,
            fontWeight: 400,
            color: colors.textSecondaryOnDark,
            fontStyle: 'italic',
            marginBottom: 24,
          }}
        >
          {identityLabel}
        </div>

        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontFamily: typography.fontFamily.brand,
              fontSize: 56,
              fontWeight: 400,
              color: colors.accent,
              lineHeight: 1,
              marginBottom: 4,
            }}
          >
            {streak}
          </div>
          <div
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 12,
              fontWeight: 400,
              color: colors.textSecondaryOnDark,
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            days of tracking
          </div>
        </div>
      </div>

      {/* GROWTH CARD */}
      <div
        style={{
          margin: '24px 16px 0',
          backgroundColor: colors.surface,
          border: `1.5px solid ${colors.border}`,
          boxShadow: shadows.card,
          borderRadius: borderRadius.lg,
          padding: 20,
        }}
      >
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 11,
            fontWeight: 400,
            color: colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            marginBottom: 16,
          }}
        >
          your growth
        </div>

        {!growthMetrics.hasEnoughData ? (
          <div
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 13,
              fontWeight: 400,
              color: colors.textSecondary,
              fontStyle: 'italic',
              textAlign: 'center',
              padding: '8px 0',
            }}
          >
            keep logging — your growth story is forming
          </div>
        ) : (
          <div>
            {/* Row 1: Avg per day */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 400,
                  color: colors.textSecondary,
                }}
              >
                {growthMetrics.avgPerDayThen}
              </span>
              <span style={{ color: colors.accent, margin: '0 10px' }}>→</span>
              <span
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 500,
                  color: colors.textPrimary,
                }}
              >
                {growthMetrics.avgPerDay}
              </span>
            </div>

            {/* Row 2: Most tracked category */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 400,
                  color: colors.textSecondary,
                  textTransform: 'capitalize',
                }}
              >
                {growthMetrics.topCategoryThen}
              </span>
              <span style={{ color: colors.accent, margin: '0 10px' }}>→</span>
              <span
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 500,
                  color: colors.textPrimary,
                  textTransform: 'capitalize',
                }}
              >
                {growthMetrics.topCategoryNow}
              </span>
            </div>

            {/* Row 3: Most frequent mood */}
            {growthMetrics.topMoodNow && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: typography.fontFamily.body,
                    fontSize: 13,
                    fontWeight: 400,
                    color: colors.textSecondary,
                    textTransform: 'capitalize',
                  }}
                >
                  {growthMetrics.topMoodThen}
                </span>
                <span style={{ color: colors.accent, margin: '0 10px' }}>→</span>
                <span
                  style={{
                    fontFamily: typography.fontFamily.body,
                    fontSize: 13,
                    fontWeight: 500,
                    color: colors.textPrimary,
                    textTransform: 'capitalize',
                  }}
                >
                  {growthMetrics.topMoodNow}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MILESTONES SECTION */}
      <div>
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 11,
            fontWeight: 400,
            color: colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            padding: '28px 24px 14px',
          }}
        >
          moments
        </div>

        <div
          style={{
            display: 'flex',
            overflowX: 'auto',
            gap: 12,
            padding: '0 16px 0 16px',
            paddingRight: 24,
            WebkitOverflowScrolling: 'touch',
            scrollBehavior: 'smooth',
          }}
        >
          {milestoneList.map(m => (
            <div
              key={m.id}
              style={{
                width: 130,
                height: 110,
                backgroundColor: m.unlocked ? colors.accentSurface : colors.fillDisabled,
                border: `1.5px solid ${m.unlocked ? colors.accent : colors.border}`,
                borderRadius: 18,
                padding: 14,
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
              }}
            >
              {/* Lock icon if locked */}
              {!m.unlocked && (
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    fontSize: 12,
                    color: colors.textDisabled,
                  }}
                >
                  🔒
                </div>
              )}

              {/* Milestone icon */}
              <div
                style={{
                  fontSize: 22,
                  color: m.unlocked ? colors.accent : colors.textDisabled,
                }}
              >
                {m.icon}
              </div>

              {/* Label + Sub-label */}
              <div>
                <div
                  style={{
                    fontFamily: typography.fontFamily.body,
                    fontSize: 12,
                    fontWeight: 500,
                    color: m.unlocked ? colors.textPrimary : colors.textDisabled,
                    lineHeight: 1.2,
                  }}
                >
                  {m.label}
                </div>
                <div
                  style={{
                    fontFamily: typography.fontFamily.body,
                    fontSize: 11,
                    fontWeight: 400,
                    color: m.unlocked ? colors.textSecondary : colors.textDisabled,
                  }}
                >
                  {m.subLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* REVIEW QUEUE */}
      {needsReviewCount > 0 && (
        <div>
          <div
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 11,
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
              padding: '28px 24px 14px',
            }}
          >
            review queue
          </div>
          <div
            style={{
              margin: '0 16px',
              backgroundColor: colors.accentSurface,
              border: `1.5px solid ${colors.border}`,
              borderRadius: 20,
              padding: 20,
            }}
          >
            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 500,
                color: colors.textPrimary,
                marginBottom: 6,
              }}
            >
              {needsReviewCount} imported move{needsReviewCount === 1 ? '' : 's'} need review
            </div>
            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 12,
                fontWeight: 400,
                color: colors.textSecondary,
                lineHeight: 1.5,
              }}
            >
              tap a move in home or all moves to assign a category
            </div>
          </div>
        </div>
      )}

      {/* PREFERENCES SECTION */}
      <div>
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 11,
            fontWeight: 400,
            color: colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            padding: '28px 24px 14px',
          }}
        >
          preferences
        </div>

        <div
          style={{
            margin: '0 16px',
            backgroundColor: colors.accentSurface,
            border: '0.5px solid rgba(142, 165, 140, 0.5)',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          {/* Reminders toggle */}
          <div
            style={{
              height: 56,
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              gap: 14,
              borderBottom: `1.5px solid ${colors.divider}`,
            }}
          >
            <span style={{ fontSize: 20, color: colors.textSecondary, flexShrink: 0 }}>
              🔔
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 400,
                color: colors.textPrimary,
                flex: 1,
              }}
            >
              reminders
            </span>
            <button
              onClick={handleReminderToggle}
              style={{
                width: 44,
                height: 24,
                backgroundColor: remindersEnabled
                  ? colors.accent
                  : colors.fillDisabled,
                border: 'none',
                borderRadius: 12,
                cursor: 'pointer',
                position: 'relative',
                transition: 'background-color 0.2s ease',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  width: 20,
                  height: 20,
                  backgroundColor: remindersEnabled ? colors.fillPrimary : colors.fillDisabled,
                  borderRadius: 10,
                  top: 2,
                  left: remindersEnabled ? 22 : 2,
                  transition: 'left 0.2s ease, background-color 0.2s ease',
                }}
              />
            </button>
          </div>

          {/* Reminder time */}
          <div
            style={{
              height: 56,
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              gap: 14,
              borderBottom: `1.5px solid ${colors.divider}`,
            }}
          >
            <span style={{ fontSize: 20, color: colors.textSecondary, flexShrink: 0 }}>
              🕐
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 400,
                color: colors.textPrimary,
                flex: 1,
              }}
            >
              reminder time
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0,
              }}
            >
              <input
                type="time"
                value={reminderTime}
                onChange={event => handleReminderTimeChange(event.target.value)}
                aria-label="Reminder time"
                style={{
                  width: 96,
                  backgroundColor: 'transparent',
                  border: 'none',
                  padding: 0,
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 400,
                  color: colors.textSecondary,
                }}
              />
              <span style={{ fontSize: 16, color: colors.textSecondary }}>›</span>
            </div>
          </div>

          {/* Clear data */}
          <div
            style={{
              height: 56,
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              gap: 14,
              cursor: 'pointer',
            }}
            onClick={() => {
              setClearDataError('');
              setShowClearConfirm(true);
            }}
          >
            <span style={{ fontSize: 20, color: colors.textSecondary, flexShrink: 0 }}>
              🗑️
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 400,
                color: colors.textSecondary,
                flex: 1,
              }}
            >
              clear all data
            </span>
          </div>

          {/* Logout */}
          <div
            style={{
              height: 56,
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              gap: 14,
              cursor: 'pointer',
              borderTop: `1.5px solid ${colors.divider}`,
            }}
            onClick={() => {
              if (onLogout) {
                onLogout();
              }
            }}
          >
            <span style={{ fontSize: 20, color: colors.textSecondary, flexShrink: 0 }}>
              🚪
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 400,
                color: colors.textSecondary,
                flex: 1,
              }}
            >
              log out
            </span>
          </div>
        </div>
      </div>

      {/* CLEAR CONFIRMATION MODAL */}
      {showClearConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: colors.overlay,
            display: 'flex',
            alignItems: 'flex-end',
            zIndex: 50,
          }}
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            style={{
              width: '100%',
              backgroundColor: colors.surfaceElevated,
              borderRadius: `${borderRadius.xl} ${borderRadius.xl} 0 0`,
              borderTop: `1.5px solid ${colors.borderStrong}`,
              boxShadow: shadows.modal,
              padding: 24,
              animation: 'slideUp 0.3s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 15,
                fontWeight: 500,
                color: colors.textPrimary,
                marginBottom: 8,
              }}
            >
              remove all your moves?
            </div>

            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 13,
                fontWeight: 400,
                color: colors.textSecondary,
                marginBottom: 24,
              }}
            >
              this can't be undone
            </div>

            {clearDataError && (
              <div
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 400,
                  color: colors.statusError,
                  marginBottom: 24,
                }}
              >
                {clearDataError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                onClick={() => setShowClearConfirm(false)}
                style={{
                  height: 52,
                  backgroundColor: 'transparent',
                  border: `1.5px solid ${colors.border}`,
                  borderRadius: 14,
                  fontFamily: typography.fontFamily.body,
                  fontSize: 14,
                  fontWeight: 500,
                  color: colors.textSecondary,
                  cursor: 'pointer',
                }}
              >
                cancel
              </button>

              <button
                onClick={handleClearData}
                style={{
                  height: 52,
                  backgroundColor: colors.fillPrimary,
                  border: 'none',
                  borderRadius: 14,
                  fontFamily: typography.fontFamily.body,
                  fontSize: 14,
                  fontWeight: 500,
                  color: colors.textOnPrimary,
                  cursor: 'pointer',
                }}
              >
                remove everything
              </button>
            </div>
          </div>

          <style>{`
            @keyframes slideUp {
              from {
                transform: translateY(100%);
              }
              to {
                transform: translateY(0);
              }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
