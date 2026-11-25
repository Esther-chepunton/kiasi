'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { colors, typography, spacing } from '@/lib/theme';
import { getCategoryColorWithOpacity } from '@/lib/category-colors';
import { chartTrackBackgroundDark } from './chart-colors';

export interface GroupedBarRow {
  category: string;
  currentPercent: number;
  projectedPercent: number;
}

interface GroupedBarChartProps {
  rows: GroupedBarRow[];
  maxPercent?: number;
}

export function GroupedBarChart({ rows, maxPercent = 100 }: GroupedBarChartProps) {
  if (rows.length === 0) {
    return null;
  }

  const scaleMax = Math.max(maxPercent, ...rows.flatMap((row) => [row.currentPercent, row.projectedPercent]), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
      <div style={{ display: 'flex', gap: spacing.sm, marginBottom: 4 }}>
        {[
          ['This month', 0.5],
          ['Projected', 1],
        ].map(([label, opacity]) => (
          <span key={label as string} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: typography.fontFamily.body, fontSize: 12, color: colors.textSecondaryOnDark }}>
            <span style={{ width: 10, height: 6, borderRadius: 2, backgroundColor: colors.textOnDark, opacity: opacity as number }} />
            {label}
          </span>
        ))}
      </div>

      {rows.map((row) => (
        <div key={row.category} style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
          <div
            style={{
              width: 80,
              flexShrink: 0,
              fontFamily: typography.fontFamily.body,
              fontSize: 12,
              color: colors.textSecondaryOnDark,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={row.category}
          >
            {row.category}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <BarTrack category={row.category} percent={row.currentPercent} scaleMax={scaleMax} opacity={0.5} />
            <BarTrack category={row.category} percent={row.projectedPercent} scaleMax={scaleMax} opacity={1} />
          </div>

          <div
            style={{
              width: 72,
              flexShrink: 0,
              textAlign: 'right',
              fontFamily: typography.fontFamily.body,
              fontSize: 12,
              color: colors.textOnDark,
            }}
          >
            {row.currentPercent}% <span aria-hidden>&rarr;</span> {row.projectedPercent}%
          </div>
        </div>
      ))}
    </div>
  );
}

function BarTrack({
  category,
  percent,
  scaleMax,
  opacity,
}: {
  category: string;
  percent: number;
  scaleMax: number;
  opacity: number;
}) {
  const width = Math.max(0, Math.min(100, (percent / scaleMax) * 100));
  const reduce = useReducedMotion();

  return (
    <div
      style={{
        height: 6,
        borderRadius: 3,
        backgroundColor: chartTrackBackgroundDark,
        overflow: 'hidden',
      }}
    >
      <motion.div
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{
          height: '100%',
          width: `${width}%`,
          transformOrigin: 'left',
          borderRadius: 3,
          backgroundColor: getCategoryColorWithOpacity(category, opacity),
        }}
      />
    </div>
  );
}
