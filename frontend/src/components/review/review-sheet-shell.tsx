'use client';

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { colors, typography, spacing, borderRadius, shadows } from '@/lib/theme';
import { EASE } from '@/components/ui';

interface ReviewSheetShellProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  isSubmitting: boolean;
  children: React.ReactNode;
}

/** Selectable option chip: light and outlined until chosen, then filled evergreen. */
export function chipStyle(selected: boolean): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    padding: '0 14px',
    borderRadius: borderRadius.pill,
    border: `1px solid ${selected ? colors.fillPrimary : colors.borderStrong}`,
    backgroundColor: selected ? colors.fillPrimary : colors.surface,
    color: selected ? colors.textOnPrimary : colors.textPrimary,
    fontFamily: typography.fontFamily.body,
    fontSize: 13,
    fontWeight: 500,
    transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
  };
}

export const sheetLabelStyle: React.CSSProperties = {
  fontFamily: typography.fontFamily.body,
  fontSize: 12,
  fontWeight: 500,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: colors.textMuted,
  marginBottom: 10,
};

/** Bottom sheet on phones, centred dialog on larger screens. */
export function ReviewSheetShell({ title, subtitle, onClose, isSubmitting, children }: ReviewSheetShellProps) {
  const reduce = useReducedMotion();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSubmitting, onClose]);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="sm:items-center sm:justify-center sm:p-6"
      style={{ position: 'fixed', inset: 0, backgroundColor: colors.overlay, display: 'flex', alignItems: 'flex-end', zIndex: 60 }}
      onClick={() => !isSubmitting && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={reduce ? false : { y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="sm:max-w-[480px] sm:!rounded-2xl"
        style={{
          width: '100%',
          backgroundColor: colors.surfaceElevated,
          borderRadius: `${borderRadius.xl} ${borderRadius.xl} 0 0`,
          border: `1px solid ${colors.border}`,
          boxShadow: shadows.modal,
          padding: spacing.md,
          maxHeight: '85vh',
          overflowY: 'auto',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md }}>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontFamily: typography.fontFamily.body, fontSize: 17, fontWeight: 600, color: colors.textPrimary }}>{title}</p>
            <p style={{ fontFamily: typography.fontFamily.body, fontSize: 13, color: colors.textSecondary, marginTop: 4, overflowWrap: 'anywhere' }}>
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            style={{ width: 36, height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10, border: `1px solid ${colors.border}`, background: colors.surface, color: colors.textSecondary }}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
