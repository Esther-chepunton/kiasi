'use client';

import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';
import { colors, spacing, borderRadius } from '@/lib/theme';
import { Card, CategoryIcon, EASE, Eyebrow, Money, PageHeader, SectionHeader, Skeleton, Stagger, StaggerItem } from '@/components/ui';
import {
  useTransactions,
  getPulseInsights,
  type SharedTransaction,
} from '@/lib/use-transactions';
import { getCategoryColor } from '@/lib/category-colors';
import { DonutChart } from '@/components/charts/DonutChart';

interface PulseProps {
  transactions?: SharedTransaction[];
}

export function Pulse({ transactions: transactionsProp }: PulseProps) {
  const reduce = useReducedMotion();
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

  const header = <PageHeader title="Pulse" subtitle="Where your money went this week, and what stands out." />;

  if (isInitialLoading && transactions.length === 0) {
    return (
      <div>
        {header}
        <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: spacing.sm }}>
          <Skeleton height={260} style={{ borderRadius: borderRadius.lg }} />
          <Skeleton height={260} style={{ borderRadius: borderRadius.lg }} />
        </div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div>
        {header}
        <Card padding="40px 24px" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '15px', fontWeight: 600 }}>No patterns yet</p>
          <p style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '6px' }}>
            Log a few moves or import a statement and your spending patterns will show up here.
          </p>
        </Card>
      </div>
    );
  }

  const moods = [
    { label: 'Impulse', key: 'impulse' },
    { label: 'Need', key: 'need' },
    { label: 'Joy', key: 'joy' },
    { label: 'Intentional', key: 'intentional' },
  ] as const;

  return (
    <div>
      {header}
      <div className="grid grid-cols-1 lg:grid-cols-5" style={{ gap: spacing.sm }}>
        <Card tone="dark" className="lg:col-span-2" padding="24px">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm, marginBottom: '20px' }}>
            <Eyebrow onDark>This week</Eyebrow>
            <span style={{ fontSize: '12px', color: colors.textSecondaryOnDark }}>
              {weekly.weekLabel}
              {weekly.daysWithData < 7 ? ` · ${weekly.daysWithData} days` : ''}
            </span>
          </div>
          {donutSegments.length > 0 ? (
            <DonutChart
              segments={donutSegments}
              centerLabel={Math.round(weekly.total).toLocaleString()}
              centerSubLabel="KES spent"
              size={176}
              strokeWidth={18}
              legendTextColor={colors.textSecondaryOnDark}
              legendMutedColor={colors.textOnDark}
            />
          ) : (
            <p style={{ fontSize: '14px', color: colors.textSecondaryOnDark }}>No spending recorded this week.</p>
          )}
        </Card>

        <Card className="lg:col-span-3" padding="20px 20px 8px">
          <SectionHeader title="Where it went" action={<span style={{ fontSize: '12px', color: colors.textMuted }}>All time</span>} />
          <Stagger delay={0.08}>
            {categoryBreakdown.map((cat, idx) => (
              <StaggerItem
                key={cat.category}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0', borderTop: idx === 0 ? 'none' : `1px solid ${colors.divider}` }}
              >
                <CategoryIcon name={cat.category} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: spacing.xs, marginBottom: '6px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{cat.category}</span>
                    <Money value={cat.amount} size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.fillSecondary, overflow: 'hidden' }}>
                      <motion.div
                        initial={reduce ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.6, delay: 0.15 + idx * 0.05, ease: EASE }}
                        style={{ height: '100%', width: `${Math.max(Number(cat.percentage), 1.5)}%`, transformOrigin: 'left', backgroundColor: getCategoryColor(cat.category), borderRadius: 3 }}
                      />
                    </div>
                    <span style={{ width: 36, textAlign: 'right', fontSize: '12px', color: colors.textSecondary }}>{cat.percentage}%</span>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </Card>

        {observations.length > 0 && (
          <Card className="lg:col-span-5" padding="20px">
            <SectionHeader title="What stands out" />
            <Stagger className="grid grid-cols-1 md:grid-cols-2" style={{ gap: '10px' }} delay={0.1}>
              {observations.map((obs, idx) => (
                <StaggerItem
                  key={idx}
                  style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '14px 16px', borderRadius: borderRadius.md, backgroundColor: colors.surfaceElevated, border: `1px solid ${colors.border}` }}
                >
                  <span style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: colors.accentSurface, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Lightbulb size={15} strokeWidth={1.75} aria-hidden />
                  </span>
                  <p style={{ fontSize: '14px', lineHeight: 1.55 }}>{obs.charAt(0).toUpperCase() + obs.slice(1)}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </Card>
        )}

        {showMoodSection && (
          <Card className="lg:col-span-5" padding="20px">
            <SectionHeader title="How it felt" />
            <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: '10px' }}>
              {moods.map(mood => (
                <div key={mood.key} style={{ padding: '14px 16px', borderRadius: borderRadius.md, border: `1px solid ${colors.border}`, backgroundColor: colors.surfaceElevated }}>
                  <Eyebrow>{mood.label}</Eyebrow>
                  <p style={{ fontSize: '22px', fontWeight: 600, marginTop: '6px' }}>{moodCounts[mood.key]}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
