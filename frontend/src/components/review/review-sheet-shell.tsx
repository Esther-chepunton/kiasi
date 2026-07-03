'use client';

import { colors, typography, spacing, borderRadius, shadows } from '@/lib/theme';

interface ReviewSheetShellProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  isSubmitting: boolean;
  children: React.ReactNode;
}

export function ReviewSheetShell({
  title,
  subtitle,
  onClose,
  isSubmitting,
  children,
}: ReviewSheetShellProps) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: colors.overlay,
        display: 'flex',
        alignItems: 'flex-end',
        zIndex: 60,
      }}
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        style={{
          width: '100%',
          backgroundColor: colors.surfaceElevated,
          borderRadius: `${borderRadius.xl} ${borderRadius.xl} 0 0`,
          borderTop: `1.5px solid ${colors.borderStrong}`,
          boxShadow: shadows.modal,
          padding: spacing.lg,
          maxHeight: '85vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 15,
            fontWeight: 500,
            color: colors.textPrimary,
            marginBottom: spacing.sm,
          }}
        >
          {title}
        </p>
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 13,
            color: colors.textSecondary,
            marginBottom: spacing.md,
          }}
        >
          {subtitle}
        </p>
        {children}
      </div>
    </div>
  );
}
