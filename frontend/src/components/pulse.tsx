'use client';

import { useMemo } from 'react';
import { colors, typography, spacing, borderRadius, shadows, CATEGORY_ICONS } from '@/lib/theme';
import {
  useTransactions,
  getPulseInsights,
  type SharedTransaction,
} from '@/lib/use-transactions';
import { getCategoryColor } from '@/lib/category-colors';
import { DonutChart } from '@/components/charts/DonutChart';
import { LoadingState } from '@/components/empty-states';

interface PulseProps {
  transactions?: SharedTransaction[];
}

export function Pulse({ transactions: transactionsProp }: PulseProps) {
  const { transactions: sharedTransactions, isInitialLoading } = useTransactions();
  const transactions = transactionsProp || sharedTransactions;

  const { weekly, categoryBreakdown, observations } = useMemo(
    () => getPulseInsights(transactions),
    [transactions]
  );

  const donutSegments = useMemo(() => {
    if (categoryBreakdown.length === 0) return [];
    const topFour = categoryBreakdown.slice(0, 4);
    const otherAmount = categoryBreakdown.slice(4).reduce((sum, item) => sum + item.amount, 0);
    const segments = topFour.map((item) => ({
      label: item.category,
      value: item.amount,
      color: getCategoryColor(item.category),
    }));
    if (otherAmount > 0) {
      segments.push({ label: 'Other', value: otherAmount, color: getCategoryColor('Other') });
    }
    return segments;
  }, [categoryBreakdown]);

  const moodCounts = useMemo(() => {
    const moods: Record<string, number> = { impulse: 0, need: 0, joy: 0, intentional: 0 };
    transactions.forEach((t) => {
      if (t.mood && Object.prototype.hasOwnProperty.call(moods, t.mood)) {
        moods[t.mood]++;
      }
    });
    return moods;
  }, [transactions]);

  const totalMoodTagged = Object.values(moodCounts).reduce((a, b) => a + b, 0);
  const showMoodSection = totalMoodTagged >= 5;

  if (isInitialLoading && transactions.length === 0) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: colors.background, paddingTop: spacing.lg }}>
        <LoadingState message="Loading pulse..." inline />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: colors.background, paddingTop: spacing.lg }}>
        <div style={{ paddingLeft: spacing.lg, marginBottom: spacing.lg }}>
          <h1 style={{ fontFamily: typography.fontFamily.brand, fontSize: '32px', color: colors.textPrimary, margin: 0 }}>
            pulse
          </h1>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '13px', fontStyle: 'italic', color: colors.textPrimary, margin: 0 }}>
            what your money is telling you
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: spacing.lg, textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: spacing.md }}>🍃</div>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', color: colors.textSecondary }}>
            log a few moves and your patterns will show up here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: colors.background, minHeight: '100vh', paddingBottom: '100px' }}>
      <div style={{ paddingTop: spacing.lg, paddingLeft: spacing.lg, marginBottom: '28px' }}>
        <h1 style={{ fontFamily: typography.fontFamily.brand, fontSize: '32px', color: colors.textPrimary, margin: 0, marginBottom: spacing.sm }}>
          pulse
        </h1>
        <p style={{ fontFamily: typography.fontFamily.body, fontSize: '13px', fontStyle: 'italic', color: colors.textPrimary, margin: 0 }}>
          what your money is telling you
        </p>
      </div>

      <div
        style={{
          backgroundColor: colors.surfaceDark,
          borderRadius: borderRadius.lg,
          padding: '20px',
          marginLeft: spacing.lg,
          marginRight: spacing.lg,
          marginBottom: spacing.md,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', letterSpacing: '0.8px', color: colors.textSecondary, textTransform: 'uppercase', margin: 0 }}>
            this week
          </p>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', color: colors.textSecondary, margin: 0 }}>
            {weekly.weekLabel}
            {weekly.daysWithData < 7 ? ` · ${weekly.daysWithData} days` : ''}
          </p>
        </div>
        {donutSegments.length > 0 && (
          <DonutChart
            segments={donutSegments}
            centerLabel={weekly.total.toFixed(0)}
            centerSubLabel="KES this week"
            size={140}
            legendTextColor={colors.textSecondaryOnDark}
            legendMutedColor={colors.textOnDark}
          />
        )}
      </div>

      {categoryBreakdown.length > 0 && (
        <div>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', letterSpacing: '0.8px', color: colors.textPrimary, textTransform: 'uppercase', padding: `${spacing.lg} ${spacing.lg} ${spacing.sm}`, margin: 0 }}>
            where it went
          </p>
          <div style={{ paddingLeft: spacing.lg, paddingRight: spacing.lg, display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {categoryBreakdown.map((cat) => (
              <div
                key={cat.category}
                style={{
                  backgroundColor: colors.surface,
                  border: `1.5px solid ${colors.border}`,
                  boxShadow: shadows.card,
                  borderRadius: borderRadius.md,
                  padding: `${spacing.sm} ${spacing.md}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: getCategoryColor(cat.category), opacity: 0.2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>
                  {CATEGORY_ICONS[cat.category] || '📌'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', fontWeight: typography.fontWeight.medium, color: colors.textPrimary, margin: 0, marginBottom: '4px' }}>
                    {cat.category}
                  </p>
                  <div style={{ height: '4px', borderRadius: '2px', backgroundColor: colors.divider, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${cat.percentage}%`, backgroundColor: getCategoryColor(cat.category), borderRadius: '2px' }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', fontWeight: typography.fontWeight.medium, color: colors.textPrimary, margin: 0 }}>
                    {cat.amount.toFixed(0)}
                  </p>
                  <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', color: colors.textSecondary, margin: 0 }}>
                    {cat.percentage}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {observations.length > 0 && (
        <div>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', letterSpacing: '0.8px', color: colors.textPrimary, textTransform: 'uppercase', padding: `${spacing.lg} ${spacing.lg} ${spacing.sm}`, margin: 0 }}>
            what I'm noticing
          </p>
          <div style={{ paddingLeft: spacing.lg, paddingRight: spacing.lg, display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {observations.map((obs, idx) => (
              <div key={idx} style={{ backgroundColor: colors.accentSurface, borderLeft: `3px solid ${colors.accent}`, borderRadius: '0 12px 12px 0', padding: '14px 16px', display: 'flex', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>✨</span>
                <p style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', color: colors.textPrimary, lineHeight: 1.6, margin: 0 }}>{obs}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showMoodSection && (
        <div>
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '11px', letterSpacing: '0.8px', color: colors.textPrimary, textTransform: 'uppercase', padding: `${spacing.lg} ${spacing.lg} ${spacing.sm}`, margin: 0 }}>
            how it felt
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.lg }}>
            {[
              { emoji: '⚡', label: 'Impulse', key: 'impulse' },
              { emoji: '🍛', label: 'Need', key: 'need' },
              { emoji: '🎁', label: 'Joy', key: 'joy' },
              { emoji: '💚', label: 'Intentional', key: 'intentional' },
            ].map((mood) => (
              <button key={mood.key} disabled style={{ backgroundColor: colors.fillPrimary, color: colors.textOnPrimary, border: 'none', borderRadius: '22px', height: '44px', fontFamily: typography.fontFamily.body, fontSize: '13px' }}>
                {mood.emoji} {mood.label} ({moodCounts[mood.key as keyof typeof moodCounts]})
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
