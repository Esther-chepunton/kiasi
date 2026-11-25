'use client';

import { useState } from 'react';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
import { ReviewSheetShell } from './review-sheet-shell';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface DirectionReviewSheetProps {
  description: string;
  amount: number;
  onClose: () => void;
  onSubmit: (transactionType: 'spending' | 'income') => Promise<void>;
}

export function DirectionReviewSheet({
  description,
  amount,
  onClose,
  onSubmit,
}: DirectionReviewSheetProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelect = async (transactionType: 'spending' | 'income') => {
    setIsSubmitting(true);
    try {
      await onSubmit(transactionType);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ReviewSheetShell
      title="Money in or out?"
      subtitle={`${description} · KES ${amount.toLocaleString()}`}
      onClose={onClose}
      isSubmitting={isSubmitting}
    >
      <p
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: 13,
          color: colors.textSecondary,
          marginBottom: spacing.md,
        }}
      >
        The statement row doesn't say which way this moved.
      </p>
      <div style={{ display: 'flex', gap: spacing.sm }}>
        <button
          disabled={isSubmitting}
          onClick={() => handleSelect('income')}
          style={{
            flex: 1,
            height: 48,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: borderRadius.button,
            border: `1px solid ${colors.borderStrong}`,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <ArrowDownLeft size={16} aria-hidden /> Money in
        </button>
        <button
          disabled={isSubmitting}
          onClick={() => handleSelect('spending')}
          style={{
            flex: 1,
            height: 48,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: borderRadius.button,
            border: `1px solid ${colors.borderStrong}`,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <ArrowUpRight size={16} aria-hidden /> Money out
        </button>
      </div>
    </ReviewSheetShell>
  );
}
