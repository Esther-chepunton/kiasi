'use client';

import { useState } from 'react';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
import { ReviewSheetShell } from './review-sheet-shell';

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
      title="choose direction"
      subtitle={`${description} · ${amount.toFixed(0)} KES · direction unknown`}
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
        is this money coming in or going out?
      </p>
      <div style={{ display: 'flex', gap: spacing.sm }}>
        <button
          disabled={isSubmitting}
          onClick={() => handleSelect('income')}
          style={{
            flex: 1,
            height: 48,
            borderRadius: borderRadius.button,
            border: 'none',
            backgroundColor: colors.fillPrimary,
            color: colors.textOnPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          income (+)
        </button>
        <button
          disabled={isSubmitting}
          onClick={() => handleSelect('spending')}
          style={{
            flex: 1,
            height: 48,
            borderRadius: borderRadius.button,
            border: 'none',
            backgroundColor: colors.fillPrimary,
            color: colors.textOnPrimary,
            fontFamily: typography.fontFamily.body,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          expense (−)
        </button>
      </div>
    </ReviewSheetShell>
  );
}
