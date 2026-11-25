'use client';

import { useState } from 'react';
import { categoryIcon, Glyph } from '@/components/ui';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
import { SPENDING_TYPES } from '@/lib/timeline/behaviour';
import type { CategoryOption } from '@/lib/timeline/types';
import { ReviewSheetShell, chipStyle, sheetLabelStyle } from './review-sheet-shell';

interface ExpenseReviewSheetProps {
  description: string;
  amount: number;
  categories: CategoryOption[];
  onClose: () => void;
  onSubmit: (categoryId: number, spendingType: string) => Promise<void>;
}

export function ExpenseReviewSheet({
  description,
  amount,
  categories,
  onClose,
  onSubmit,
}: ExpenseReviewSheetProps) {
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [spendingType, setSpendingType] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = categoryId !== null && spendingType !== null;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      await onSubmit(categoryId, spendingType);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ReviewSheetShell
      title="Review this expense"
      subtitle={`${description} · KES ${amount.toLocaleString()}`}
      onClose={onClose}
      isSubmitting={isSubmitting}
    >
      <p style={sheetLabelStyle}>Category</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            disabled={isSubmitting}
            aria-pressed={categoryId === cat.id}
            onClick={() => setCategoryId(cat.id)}
            style={chipStyle(categoryId === cat.id)}
          >
            {(() => { const Icon = categoryIcon(cat.name); return <Icon size={16} strokeWidth={1.75} aria-hidden />; })()} {cat.name}
          </button>
        ))}
      </div>
      <p style={sheetLabelStyle}>Spending type</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
        {SPENDING_TYPES.map((type) => (
          <button
            key={type.value}
            disabled={isSubmitting}
            aria-pressed={spendingType === type.value}
            onClick={() => setSpendingType(type.value)}
            style={chipStyle(spendingType === type.value)}
          >
            <Glyph name={type.icon} size={16} /> {type.label}
          </button>
        ))}
      </div>
      <button
        disabled={!canSubmit || isSubmitting}
        onClick={handleSubmit}
        style={{
          width: '100%',
          height: 48,
          borderRadius: borderRadius.button,
          border: 'none',
          backgroundColor: canSubmit ? colors.fillPrimary : colors.fillDisabled,
          color: canSubmit ? colors.textOnPrimary : colors.textOnDisabled,
          fontFamily: typography.fontFamily.body,
          fontSize: 14,
          fontWeight: 500,
          cursor: canSubmit ? 'pointer' : 'not-allowed',
        }}
      >
        {isSubmitting ? 'Saving…' : 'Save review'}
      </button>
    </ReviewSheetShell>
  );
}
