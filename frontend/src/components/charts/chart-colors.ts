import { colors } from '@/lib/theme';
import { getCategoryColor, getCategoryColorWithOpacity } from '@/lib/category-colors';

/** Track background for charts on light surfaces */
export const chartTrackBackgroundLight = 'rgba(52, 76, 61, 0.08)';

/** Track background for charts on dark (evergreen) containers */
export const chartTrackBackgroundDark = 'rgba(191, 207, 187, 0.45)';

export function getSeriesColor(category: string): string {
  return getCategoryColor(category);
}

/** Same category colour at stepped opacity for related series (e.g. current vs projected) */
export function getRelatedSeriesOpacity(index: number): number {
  const steps = [1, 0.5];
  return steps[index % steps.length];
}

export function getRelatedSeriesColor(category: string, index: number): string {
  return getCategoryColorWithOpacity(category, getRelatedSeriesOpacity(index));
}

/** Moss opacity steps for single-hue comparisons on dark backgrounds */
export function getAccentOpacity(index: number): number {
  const steps = [1, 0.7, 0.5, 0.35];
  return steps[index % steps.length];
}

export function accentWithOpacity(opacity: number): string {
  const hex = colors.accent;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
