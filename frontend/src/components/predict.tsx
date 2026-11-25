'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lightbulb, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { colors, spacing, borderRadius, shadows } from '@/lib/theme';
import { Card, EASE, Eyebrow, Money, PageHeader, SectionHeader, Stagger, StaggerItem } from '@/components/ui';
import {
  useTransactions,
  getPredictInsights,
  getScenarioResult,
  SCENARIOS,
  type SharedTransaction,
} from '@/lib/use-transactions';
import { GroupedBarChart } from '@/components/charts/GroupedBarChart';

interface PredictProps {
  transactions?: SharedTransaction[];
}

export function Predict({ transactions: transactionsProp }: PredictProps) {
  const [mode, setMode] = useState<'time-machine' | 'switch'>('time-machine');
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
  const { transactions: sharedTransactions } = useTransactions();
  const transactions = transactionsProp || sharedTransactions;

  const insights = useMemo(() => getPredictInsights(transactions), [transactions]);
  const scenarioResult = useMemo(
    () => getScenarioResult(selectedScenario, insights.monthData),
    [selectedScenario, insights.monthData]
  );

  const { stage, stage1, stage2, stage3, stage4, projections, observations } = insights;

  const TrendIcon = stage1.trend === 'up' ? TrendingUp : stage1.trend === 'down' ? TrendingDown : Minus;
  const trendLabel = stage1.trend === 'up' ? 'Rising' : stage1.trend === 'down' ? 'Easing' : 'Steady';

  const stat = (label: string, value: ReactNode, hint?: string) => (
    <StaggerItem
      style={{ padding: '16px 18px', borderRadius: borderRadius.md, backgroundColor: 'rgba(191, 207, 187, 0.07)', border: '1px solid rgba(191, 207, 187, 0.10)' }}
    >
      <Eyebrow onDark>{label}</Eyebrow>
      <div style={{ marginTop: '8px', fontSize: '22px', fontWeight: 600, color: colors.textOnDark }}>{value}</div>
      {hint && <p style={{ fontSize: '12px', color: colors.textSecondaryOnDark, marginTop: '4px' }}>{hint}</p>}
    </StaggerItem>
  );

  const row = (label: string, value: ReactNode, strong = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm, padding: '10px 0', borderTop: `1px solid ${colors.divider}` }}>
      <span style={{ fontSize: '14px', color: strong ? colors.textPrimary : colors.textSecondary, fontWeight: strong ? 500 : 400 }}>{label}</span>
      <span style={{ fontSize: '14px', fontWeight: 600 }}>{value}</span>
    </div>
  );

  return (
    <div>
      <PageHeader title="Forecast" subtitle="Where your current habits are heading, and what a change would do." />

      <Card tone="dark" padding="24px" style={{ marginBottom: spacing.sm }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginBottom: '16px' }}>
          <Eyebrow onDark>Your baseline</Eyebrow>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: colors.textSecondaryOnDark }}>
            <TrendIcon size={15} aria-hidden /> {trendLabel}
          </span>
        </div>
        <Stagger className="grid grid-cols-2 lg:grid-cols-4" style={{ gap: '10px' }}>
          {stat('Days tracked', stage1.daysTracked)}
          {stat('Average per day', <Money value={stage1.avgDailySpend} size={22} weight={600} countUp />)}
          {stat('Burn rate', <Money value={stage1.burnRate} size={22} weight={600} countUp />, 'per day')}
          {stat('Trend', trendLabel)}
        </Stagger>
      </Card>

      {stage >= 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-3" style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
          <Card padding="20px">
            <SectionHeader
              title="This week"
              action={stage2.weekDaysWithData < 7 ? <span style={{ fontSize: '12px', color: colors.textMuted }}>{stage2.weekDaysWithData} days</span> : undefined}
            />
            <Money value={stage2.weekTotal} size={26} weight={600} countUp />
            <div style={{ marginTop: '12px' }}>
              {stage2.topCategory && row('Biggest category', stage2.topCategory)}
              {stage2.weekOverWeekChange !== null &&
                row('Week over week', `${stage2.weekOverWeekChange > 0 ? '+' : ''}${stage2.weekOverWeekChange}%`)}
              {row('Next week, projected', <Money value={stage2.nextWeekProjection} size={14} weight={600} />, true)}
            </div>
          </Card>

          {stage >= 3 && (
            <Card padding="20px">
              <SectionHeader title="This month" />
              <Money value={stage3.monthTotal} size={26} weight={600} countUp />
              <div style={{ marginTop: '12px' }}>
                {row('Next month, projected', <Money value={stage3.nextMonthProjection} size={14} weight={600} />, true)}
                {stage3.incomeDepletionDays !== null &&
                  row('Income lasts', stage3.incomeDepletionDays === 0 ? 'Already used' : `About ${stage3.incomeDepletionDays} days`)}
              </div>
            </Card>
          )}

          {stage >= 4 && (
            <Card padding="20px">
              <SectionHeader title="Long term" />
              <p style={{ fontSize: '26px', fontWeight: 600 }}>{stage4.monthSpan} months</p>
              <div style={{ marginTop: '12px' }}>
                {row('Steadiest category', stage4.topCategoryStability)}
                {row('Trajectory', stage4.trajectory.charAt(0).toUpperCase() + stage4.trajectory.slice(1))}
              </div>
            </Card>
          )}
        </div>
      )}

      {stage >= 2 && (
        <Card padding="20px">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap', marginBottom: '16px' }}>
            <SectionHeader title={mode === 'time-machine' ? 'At this pace' : 'Try a change'} style={{ marginBottom: 0 }} />
            <div role="tablist" aria-label="Forecast mode" style={{ display: 'inline-flex', padding: '3px', borderRadius: borderRadius.md, backgroundColor: colors.fillSecondary }}>
              {(['time-machine', 'switch'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setSelectedScenario(null);
                  }}
                  style={{ position: 'relative', minHeight: '34px', padding: '0 14px', border: 'none', borderRadius: '9px', background: 'none', fontSize: '13px', fontWeight: 500, color: mode === m ? colors.textPrimary : colors.textSecondary }}
                >
                  {mode === m && (
                    <motion.span
                      layoutId="forecast-mode"
                      transition={{ duration: 0.25, ease: EASE }}
                      style={{ position: 'absolute', inset: 0, borderRadius: '9px', backgroundColor: colors.surfaceElevated, boxShadow: shadows.card }}
                    />
                  )}
                  <span style={{ position: 'relative' }}>{m === 'time-machine' ? 'Projection' : 'What if'}</span>
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {mode === 'time-machine' ? (
              <motion.div key="tm" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <p style={{ fontSize: '15px', fontWeight: 500, lineHeight: 1.55, marginBottom: '16px' }}>
                  {observations[0] ? observations[0].charAt(0).toUpperCase() + observations[0].slice(1) : 'Keep logging to see where your spending is heading.'}
                </p>
                {projections.length > 0 && (
                  <div style={{ backgroundColor: colors.surfaceDark, borderRadius: borderRadius.md, padding: '20px', marginBottom: '16px' }}>
                    <GroupedBarChart
                      rows={projections.map(proj => ({ category: proj.category, currentPercent: proj.currentPercent, projectedPercent: proj.projectedPercent }))}
                    />
                  </div>
                )}
                {observations.length > 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: '10px' }}>
                    {observations.slice(1).map((obs, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '12px', padding: '14px 16px', borderRadius: borderRadius.md, backgroundColor: colors.surfaceElevated, border: `1px solid ${colors.border}` }}>
                        <Lightbulb size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
                        <p style={{ fontSize: '14px', lineHeight: 1.55 }}>{obs.charAt(0).toUpperCase() + obs.slice(1)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="sw" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <p style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '12px' }}>Pick a change to see its effect over the next 30 days.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                  {SCENARIOS.map(scenario => {
                    const on = selectedScenario === scenario.id;
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSelectedScenario(on ? null : scenario.id)}
                        style={{
                          minHeight: '38px',
                          padding: '0 14px',
                          borderRadius: borderRadius.pill,
                          border: `1px solid ${on ? colors.fillPrimary : colors.borderStrong}`,
                          backgroundColor: on ? colors.fillPrimary : colors.surfaceElevated,
                          color: on ? colors.textOnPrimary : colors.textPrimary,
                          fontSize: '13px',
                          fontWeight: 500,
                          transition: 'background-color 150ms ease, color 150ms ease',
                        }}
                      >
                        {scenario.label}
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence>
                  {scenarioResult && (
                    <motion.div
                      key={scenarioResult.scenario}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="grid grid-cols-1 md:grid-cols-3"
                      style={{ gap: '10px' }}
                    >
                      <div style={{ padding: '16px', borderRadius: borderRadius.md, backgroundColor: colors.surfaceDark, color: colors.textOnDark }}>
                        <Eyebrow onDark>Extra breathing room</Eyebrow>
                        <div style={{ marginTop: '8px' }}>
                          <Money value={scenarioResult.breathing} size={24} weight={600} countUp />
                        </div>
                      </div>
                      <div style={{ padding: '16px', borderRadius: borderRadius.md, border: `1px solid ${colors.border}`, backgroundColor: colors.surfaceElevated }}>
                        <Eyebrow>If nothing changes</Eyebrow>
                        <div style={{ marginTop: '8px' }}>
                          <Money value={scenarioResult.currentProjected} size={20} weight={600} />
                        </div>
                      </div>
                      <div style={{ padding: '16px', borderRadius: borderRadius.md, border: `1px solid ${colors.border}`, backgroundColor: colors.surfaceElevated }}>
                        <Eyebrow>With this change</Eyebrow>
                        <div style={{ marginTop: '8px' }}>
                          <Money value={scenarioResult.afterAdjustment} size={20} weight={600} />
                        </div>
                      </div>
                      <p className="md:col-span-3" style={{ fontSize: '12px', color: colors.textMuted }}>
                        Based on your recent patterns. An estimate, not a guarantee.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      )}
    </div>
  );
}
