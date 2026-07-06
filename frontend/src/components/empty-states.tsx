/**
 * Empty States, Loading States, and Error States
 * Designed UI for all non-data scenarios
 */
'use client';

import { colors, typography, spacing, borderRadius } from '@/lib/theme';

interface LoadingStateProps {
  message?: string;
  inline?: boolean;
}

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

/**
 * Loading State - Three pulsing Moss dots
 */
export function LoadingState({ message = 'Loading your awareness...', inline = false }: LoadingStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: inline ? 'auto' : '100vh',
        backgroundColor: inline ? 'transparent' : colors.background,
        padding: inline ? spacing.md : spacing.lg,
      }}
    >
      <style>{`
        @keyframes pulse-dot {
          0%, 60%, 100% { opacity: 0.4; }
          30% { opacity: 1; }
        }
        .pulse-dot-1 { animation: pulse-dot 1.4s ease-in-out infinite; }
        .pulse-dot-2 { animation: pulse-dot 1.4s ease-in-out infinite 0.2s; }
        .pulse-dot-3 { animation: pulse-dot 1.4s ease-in-out infinite 0.4s; }
      `}</style>

      {/* Three pulsing dots */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: spacing.lg,
        }}
      >
        <div
          className="pulse-dot-1"
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: colors.accent,
          }}
        />
        <div
          className="pulse-dot-2"
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: colors.accent,
          }}
        />
        <div
          className="pulse-dot-3"
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: colors.accent,
          }}
        />
      </div>

      {/* Message */}
      <p
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: '14px',
          color: colors.textSecondary,
          textAlign: 'center',
          margin: 0,
        }}
      >
        {message}
      </p>
    </div>
  );
}

/**
 * Error State - With retry button
 */
export function ErrorState({ message = 'something didn\'t load — tap to retry', onRetry }: ErrorStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: colors.background,
        padding: spacing.lg,
      }}
    >
      {/* Alert Icon */}
      <div
        style={{
          fontSize: '32px',
          marginBottom: spacing.md,
        }}
      >
        ⚠️
      </div>

      {/* Message */}
      <p
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: '14px',
          color: colors.textSecondary,
          textAlign: 'center',
          margin: 0,
          marginBottom: spacing.md,
        }}
      >
        {message}
      </p>

      {/* Retry Button */}
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            backgroundColor: colors.fillPrimary,
            color: colors.textOnPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: '14px',
            fontWeight: typography.fontWeight.medium,
            padding: `${spacing.sm} ${spacing.md}`,
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            minHeight: '48px',
            minWidth: '48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label="Retry loading"
        >
          tap to retry
        </button>
      )}
    </div>
  );
}

/**
 * Empty Data State - Generic empty state for data screens
 */
interface EmptyDataStateProps {
  icon?: string;
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyDataState({ icon = '🍃', title, subtitle, action }: EmptyDataStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.lg,
        textAlign: 'center',
      }}
    >
      {/* Icon */}
      <div
        style={{
          fontSize: '40px',
          marginBottom: spacing.md,
        }}
      >
        {icon}
      </div>

      {/* Title */}
      <p
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: '14px',
          fontWeight: typography.fontWeight.medium,
          color: colors.textSecondary,
          margin: 0,
          marginBottom: spacing.xs,
        }}
      >
        {title}
      </p>

      {/* Subtitle */}
      {subtitle && (
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '13px',
            color: colors.textSecondary,
            opacity: 0.7,
            margin: 0,
            marginBottom: spacing.md,
          }}
        >
          {subtitle}
        </p>
      )}

      {/* Action Button */}
      {action && (
        <button
          onClick={action.onClick}
          style={{
            backgroundColor: colors.fillPrimary,
            color: colors.textOnPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: '13px',
            fontWeight: typography.fontWeight.medium,
            padding: `${spacing.sm} ${spacing.md}`,
            borderRadius: borderRadius.md,
            border: 'none',
            cursor: 'pointer',
            minHeight: '48px',
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
