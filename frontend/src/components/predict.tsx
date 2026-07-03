'use client';

import { useMemo, useState } from 'react';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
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

  return (
    <div style={{ backgroundColor: colors.background, minHeight: '100vh', paddingBottom: 120 }}>
      <div style={{ paddingLeft: spacing.md, paddingTop: spacing.xl }}>
        <div
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: 32,
            fontWeight: 400,
            color: colors.textPrimary,
            marginBottom: spacing.xs,
          }}
        >
          predict
        </div>
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 13,
            fontWeight: 400,
            color: colors.textSecondary,
            fontStyle: 'italic',
          }}
        >
          where your habits are taking you
        </div>
      </div>

      {/* Stage 1 — always visible */}
      <div
        style={{
          backgroundColor: colors.surfaceDark,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          margin: `${spacing.lg} ${spacing.md}`,
        }}
      >
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 11,
            color: colors.textSecondaryOnDark,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            marginBottom: spacing.sm,
          }}
        >
          building your financial picture
        </div>
        <div style={{ fontFamily: typography.fontFamily.body, fontSize: 14, color: colors.textOnDark, lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 8px' }}>days tracked: {stage1.daysTracked}</p>
          <p style={{ margin: '0 0 8px' }}>avg daily spend: {stage1.avgDailySpend.toLocaleString()} KES</p>
          <p style={{ margin: '0 0 8px' }}>burn rate: {stage1.burnRate.toLocaleString()} KES/day</p>
          <p style={{ margin: 0 }}>
            spending trend: {stage1.trend === 'up' ? 'rising' : stage1.trend === 'down' ? 'easing' : 'steady'}
          </p>
        </div>
      </div>

      {stage >= 2 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center', gap: spacing.xs, margin: `${spacing.lg} 0` }}>
            {(['time-machine', 'switch'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setSelectedScenario(null);
                }}
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontWeight: 500,
                  padding: `0 ${spacing.sm}`,
                  height: 40,
                  borderRadius: 20,
                  border: mode === m ? 'none' : `1.5px solid ${colors.border}`,
                  cursor: 'pointer',
                  backgroundColor: mode === m ? colors.fillPrimary : colors.fillSecondary,
                  color: mode === m ? colors.textOnPrimary : colors.textOnSecondary,
                  textTransform: 'capitalize',
                }}
              >
                {m === 'time-machine' ? 'time machine' : 'switch'}
              </button>
            ))}
          </div>

          <div
            style={{
              backgroundColor: colors.accentSurface,
              borderRadius: borderRadius.button,
              padding: spacing.md,
              margin: `0 ${spacing.md} ${spacing.md}`,
            }}
          >
            <div style={{ fontSize: 11, color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 8 }}>
              weekly summary {stage2.weekDaysWithData < 7 ? `(${stage2.weekDaysWithData} days this week)` : ''}
            </div>
            <p style={{ margin: '0 0 6px', fontSize: 14, color: colors.textPrimary }}>
              this week: {stage2.weekTotal.toLocaleString()} KES
              {stage2.topCategory ? ` · biggest: ${stage2.topCategory}` : ''}
            </p>
            {stage2.weekOverWeekChange !== null && (
              <p style={{ margin: '0 0 6px', fontSize: 13, color: colors.textSecondary }}>
                week-over-week: {stage2.weekOverWeekChange > 0 ? '+' : ''}
                {stage2.weekOverWeekChange}%
              </p>
            )}
            <p style={{ margin: 0, fontSize: 13, color: colors.textSecondary }}>
              next week projection: {stage2.nextWeekProjection.toLocaleString()} KES
            </p>
          </div>
        </>
      )}

      {stage >= 3 && (
        <div
          style={{
            backgroundColor: colors.accentSurface,
            borderRadius: borderRadius.button,
            padding: spacing.md,
            margin: `0 ${spacing.md} ${spacing.md}`,
          }}
        >
          <div style={{ fontSize: 11, color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 8 }}>
            monthly outlook
          </div>
          <p style={{ margin: '0 0 6px', fontSize: 14, color: colors.textPrimary }}>
            this month: {stage3.monthTotal.toLocaleString()} KES
          </p>
          <p style={{ margin: '0 0 6px', fontSize: 13, color: colors.textSecondary }}>
            projected next month: {stage3.nextMonthProjection.toLocaleString()} KES
          </p>
          {stage3.incomeDepletionDays !== null && (
            <p style={{ margin: 0, fontSize: 13, color: colors.textSecondary }}>
              income depletion estimate:{' '}
              {stage3.incomeDepletionDays === 0
                ? 'balance exhausted'
                : `~${stage3.incomeDepletionDays} days at current burn`}
            </p>
          )}
        </div>
      )}

      {stage >= 4 && (
        <div
          style={{
            backgroundColor: colors.accentSurface,
            borderRadius: borderRadius.button,
            padding: spacing.md,
            margin: `0 ${spacing.md} ${spacing.md}`,
          }}
        >
          <div style={{ fontSize: 11, color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 8 }}>
            long-term trajectory
          </div>
          <p style={{ margin: '0 0 6px', fontSize: 14, color: colors.textPrimary }}>
            {stage4.monthSpan} months of history · top category: {stage4.topCategoryStability}
          </p>
          <p style={{ margin: 0, fontSize: 13, color: colors.textSecondary }}>
            spending trajectory: {stage4.trajectory}
          </p>
        </div>
      )}

      {stage >= 2 && mode === 'time-machine' && (
        <div style={{ paddingTop: spacing.md }}>
          <div
            style={{
              backgroundColor: colors.surfaceDark,
              borderRadius: borderRadius.lg,
              padding: spacing.md,
              margin: `0 ${spacing.md} ${spacing.lg}`,
            }}
          >
            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 11,
                color: colors.textSecondaryOnDark,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
                marginBottom: spacing.sm,
              }}
            >
              at this pace
            </div>
            <div
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 16,
                fontWeight: 500,
                color: colors.textOnDark,
                lineHeight: 1.5,
                marginBottom: spacing.lg,
              }}
            >
              {observations[0] || 'Continue logging to see your spending predictions.'}
            </div>
            {projections.length > 0 && (
              <GroupedBarChart
                rows={projections.map((proj) => ({
                  category: proj.category,
                  currentPercent: proj.currentPercent,
                  projectedPercent: proj.projectedPercent,
                }))}
              />
            )}
          </div>
          {observations.map((obs, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: colors.accentSurface,
                borderLeft: `3px solid ${colors.accent}`,
                borderRadius: borderRadius.button,
                padding: spacing.md,
                margin: `0 ${spacing.md} ${spacing.md}`,
              }}
            >
              <div style={{ fontFamily: typography.fontFamily.body, fontSize: 14, color: colors.textPrimary, lineHeight: 1.6 }}>
                ✨ {obs}
              </div>
            </div>
          ))}
        </div>
      )}

      {stage >= 2 && mode === 'switch' && (
        <div>
          <div
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 13,
              color: colors.textSecondary,
              padding: `0 ${spacing.lg}`,
              marginBottom: spacing.md,
            }}
          >
            test a change — see what shifts
          </div>
          <div
            style={{
              display: 'flex',
              overflowX: 'auto',
              gap: spacing.xs,
              padding: `0 ${spacing.md}`,
              marginBottom: spacing.lg,
            }}
          >
            {SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                onClick={() =>
                  setSelectedScenario(selectedScenario === scenario.id ? null : scenario.id)
                }
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  padding: `0 ${spacing.md}`,
                  height: 40,
                  borderRadius: 20,
                  border: selectedScenario === scenario.id ? 'none' : `1.5px solid ${colors.border}`,
                  cursor: 'pointer',
                  backgroundColor: selectedScenario === scenario.id ? colors.fillPrimary : colors.fillSecondary,
                  color: selectedScenario === scenario.id ? colors.textOnPrimary : colors.textOnSecondary,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {scenario.label}
              </button>
            ))}
          </div>
          {scenarioResult && (
            <div
              style={{
                backgroundColor: colors.accentSurface,
                border: `1.5px solid ${colors.accent}`,
                borderRadius: borderRadius.button,
                padding: spacing.md,
                margin: `0 ${spacing.md} ${spacing.lg}`,
              }}
            >
              <div style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 1.6, marginBottom: spacing.md }}>
                if you {scenarioResult.scenario.toLowerCase()}, in 30 days you could have{' '}
                <strong>{scenarioResult.breathing.toLocaleString()} KES</strong> more breathing room
              </div>
              <div style={{ fontSize: 13, color: colors.textPrimary }}>
                if nothing changes: {scenarioResult.currentProjected.toLocaleString()} KES
              </div>
              <div style={{ fontSize: 13, color: colors.textPrimary, marginTop: 4 }}>
                with your change: {scenarioResult.afterAdjustment.toLocaleString()} KES
              </div>
              <div style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic', marginTop: spacing.md }}>
                this is a pattern estimate, not a guarantee
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
