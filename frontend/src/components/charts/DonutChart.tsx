'use client';

import { colors, typography } from '@/lib/theme';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel?: string | number;
  centerSubLabel?: string;
  size?: number;
  strokeWidth?: number;
  legendTextColor?: string;
  legendMutedColor?: string;
}

export function DonutChart({
  segments,
  centerLabel,
  centerSubLabel = 'KES',
  size = 120,
  strokeWidth = 14,
  legendTextColor = colors.textSecondaryOnDark,
  legendMutedColor = colors.textOnDark,
}: DonutChartProps) {
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);

  if (total === 0) {
    return null;
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulative = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-hidden>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={colors.textSecondaryOnDark}
            strokeWidth={strokeWidth}
            opacity={0.25}
          />
          {visible.map((segment, index) => {
            const fraction = segment.value / total;
            const dash = fraction * circumference;
            const gap = circumference - dash;
            const offset = circumference * (1 - cumulative);
            cumulative += fraction;

            return (
              <circle
                key={`${segment.label}-${index}`}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${center} ${center})`}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        {centerLabel !== undefined && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontFamily: typography.fontFamily.brand,
                fontSize: 22,
                color: legendMutedColor,
                lineHeight: 1,
              }}
            >
              {centerLabel}
            </span>
            {centerSubLabel && (
              <span
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 10,
                  color: legendTextColor,
                  marginTop: 4,
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                }}
              >
                {centerSubLabel}
              </span>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {visible.map((segment) => (
          <div key={segment.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                backgroundColor: segment.color,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 11,
                color: legendTextColor,
              }}
            >
              {segment.label}
            </span>
            <span
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 11,
                color: legendMutedColor,
              }}
            >
              {Math.round((segment.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
