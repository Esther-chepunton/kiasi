'use client';

import { useState } from 'react';
import { categoryIcon, Glyph } from '@/components/ui';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';
import { SPENDING_TYPES } from '@/lib/timeline/behaviour';
import type { CategoryOption } from '@/lib/timeline/types';
import { ReviewSheetShell } from './review-sheet-shell';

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

  const chipStyle = (selected: boolean) => ({
    padding: `8px ${spacing.md}`,
    borderRadius: borderRadius.chip,
    border: 'none',
    backgroundColor: selected ? colors.accent : colors.fillPrimary,
    color: colors.textOnPrimary,
    fontFamily: typography.fontFamily.body,
    fontSize: 13,
    cursor: 'pointer' as const,
  });

  return (
    <ReviewSheetShell
      title="assign category & spending type"
      subtitle={`${description} · −${amount.toFixed(0)} KES · expense`}
      onClose={onClose}
      isSubmitting={isSubmitting}
    >
      <p style={{ fontFamily: typography.fontFamily.body, fontSize: 12, color: colors.textSecondary, marginBottom: spacing.xs }}>
        behavioural category
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            disabled={isSubmitting}
            onClick={() => setCategoryId(cat.id)}
            style={chipStyle(categoryId === cat.id)}
          >
            {(() => { const Icon = categoryIcon(cat.name); return <Icon size={16} strokeWidth={1.75} aria-hidden />; })()} {cat.name}
          </button>
        ))}
      </div>
      <p style={{ fontFamily: typography.fontFamily.body, fontSize: 12, color: colors.textSecondary, marginBottom: spacing.xs }}>
        spending type
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
        {SPENDING_TYPES.map((type) => (
          <button
            key={type.value}
            disabled={isSubmitting}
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
        {isSubmitting ? 'saving...' : 'complete review'}
      </button>
    </ReviewSheetShell>
  );
}
