/**
 * Permanent behavioural category → colour mapping.
 * Every category uses the same colour across the entire application.
 */

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#73BA8E',
  Transport: '#6B8A8A',
  Household: '#7A8B5C',
  Health: '#7A8FA8',
  Shopping: '#A67B5B',
  Entertainment: '#9A8B5C',
  Savings: '#344C3D',
  Airtime: '#5A8F7A',
  Utilities: '#4A6B58',
  Income: '#73BA8E',
  Other: '#8B7E6B',
  Uncategorized: '#8B7E6B',
};

export const CATEGORY_ALIASES: Record<string, string> = {
  Fun: 'Entertainment',
};

/** Unique chart palette derived from the category registry */
export const CHART_PALETTE = [
  '#73BA8E',
  '#6B8A8A',
  '#7A8B5C',
  '#7A8FA8',
  '#A67B5B',
  '#9A8B5C',
  '#344C3D',
  '#5A8F7A',
  '#4A6B58',
  '#8B7E6B',
] as const;

export function getCategoryColor(category: string): string {
  const resolved = CATEGORY_ALIASES[category] ?? category;
  return CATEGORY_COLORS[resolved] ?? CATEGORY_COLORS.Other;
}

export function getCategoryColorWithOpacity(category: string, opacity: number): string {
  const hex = getCategoryColor(category);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
