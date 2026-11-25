'use client';

import { useState } from 'react';
import { Glyph } from '@/components/ui';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
import { INCOME_SOURCES } from '@/lib/timeline/behaviour';
import { ReviewSheetShell } from './review-sheet-shell';

interface IncomeReviewSheetProps {
  description: string;
  amount: number;
  onClose: () => void;
  onSubmit: (incomeSource: string) => Promise<void>;
}

export function IncomeReviewSheet({
  description,
  amount,
  onClose,
  onSubmit,
}: IncomeReviewSheetProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelect = async (incomeSource: string) => {
    setIsSubmitting(true);
    try {
      await onSubmit(incomeSource);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ReviewSheetShell
      title="assign income source"
      subtitle={`${description} · +${amount.toFixed(0)} KES · income`}
      onClose={onClose}
      isSubmitting={isSubmitting}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs }}>
        {INCOME_SOURCES.map((source) => (
          <button
            key={source.value}
            disabled={isSubmitting}
            onClick={() => handleSelect(source.value)}
            style={{
              padding: `8px ${spacing.md}`,
              borderRadius: borderRadius.chip,
              border: 'none',
              backgroundColor: colors.fillPrimary,
              color: colors.textOnPrimary,
              fontFamily: typography.fontFamily.body,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <Glyph name={source.icon} size={16} /> {source.name}
          </button>
        ))}
      </div>
    </ReviewSheetShell>
  );
}
