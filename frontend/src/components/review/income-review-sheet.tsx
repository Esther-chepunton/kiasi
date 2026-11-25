'use client';

import { useState } from 'react';
import { Glyph } from '@/components/ui';
import { spacing } from '@/lib/theme';
import { INCOME_SOURCES } from '@/lib/timeline/behaviour';
import { ReviewSheetShell, chipStyle, sheetLabelStyle } from './review-sheet-shell';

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
      title="Where did this come from?"
      subtitle={`${description} · +KES ${amount.toLocaleString()}`}
      onClose={onClose}
      isSubmitting={isSubmitting}
    >
      <p style={sheetLabelStyle}>Income source</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs }}>
        {INCOME_SOURCES.map((source) => (
          <button
            key={source.value}
            disabled={isSubmitting}
            onClick={() => handleSelect(source.value)}
            style={chipStyle(false)}
          >
            <Glyph name={source.icon} size={16} /> {source.name}
          </button>
        ))}
      </div>
    </ReviewSheetShell>
  );
}
