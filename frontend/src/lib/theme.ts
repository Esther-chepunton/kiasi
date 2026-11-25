/**
 * Kiasi Design System
 * Semantic tokens for behavioral money tracking
 */

// ============================================================================
// BRAND — immutable anchors (theme.ts only; components use semantic tokens)
// ============================================================================

export const brand = {
  sageHint: '#BFCFBB',
  sage: '#8EA58C',
  moss: '#73BA8E',
  evergreen: '#344C3D',
} as const;

// ============================================================================
// SEMANTIC COLOUR TOKENS — LIGHT
// ============================================================================

export const light = {
  // Surfaces
  background: brand.sageHint,
  surface: '#F0F3EF',
  surfaceElevated: '#FAFBF9',
  surfaceDark: brand.evergreen,
  surfaceInset: 'rgba(52, 76, 61, 0.04)',

  // Text
  textPrimary: brand.evergreen,
  textSecondary: '#455548',
  textMuted: '#5A6F62',
  textOnDark: brand.sageHint,
  textSecondaryOnDark: '#B5C9B3',
  textPlaceholder: 'rgba(52, 76, 61, 0.45)',
  textDisabled: 'rgba(69, 85, 72, 0.50)',
  textAmount: brand.evergreen,

  // Borders
  border: 'rgba(52, 76, 61, 0.12)',
  borderStrong: 'rgba(52, 76, 61, 0.20)',
  divider: 'rgba(52, 76, 61, 0.08)',

  // Interactive fills
  fillPrimary: brand.evergreen,
  textOnPrimary: brand.sageHint,
  fillPrimaryHover: '#2A3F33',
  fillPrimaryPressed: '#1F2F27',
  fillSecondary: 'rgba(52, 76, 61, 0.06)',
  textOnSecondary: brand.evergreen,
  fillDisabled: 'rgba(142, 165, 140, 0.20)',
  textOnDisabled: 'rgba(69, 85, 72, 0.55)',

  // Accent
  accent: brand.moss,
  accentSurface: 'rgba(115, 186, 142, 0.12)',

  // Status
  statusWarning: '#6B4E32',
  statusWarningSurface: 'rgba(107, 78, 50, 0.12)',
  statusError: '#5C3828',
  statusErrorSurface: 'rgba(92, 56, 40, 0.10)',

  // Utility
  overlay: 'rgba(52, 76, 61, 0.40)',
  focus: brand.moss,
} as const;

/** Dark theme placeholder — same keys, values TBD */
export const dark: typeof light = { ...light };

export type ThemeTokens = typeof light;

/** Semantic colour tokens for components */
export const colors = light;

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export const typography = {
  fontFamily: {
    // IBM Plex Sans throughout: a finance/banking face with tabular figures for amounts.
    brand: "'IBM Plex Sans', system-ui, sans-serif",
    body: "'IBM Plex Sans', system-ui, sans-serif",
  },

  fontSize: {
    display: '40px',
    heading: '32px',
    title: '14px',
    body: '14px',
    caption: '12px',
    label: '11px',
    // Legacy aliases
    appTitle: '32px',
    heroNumber: '40px',
    sectionHeader: '13px',
    labelLegacy: '12px',
    micro: '11px',
  },

  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
  },

  letterSpacing: {
    normal: '0px',
    sectionHeader: '0.8px',
  },

  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    loose: 1.75,
  },
};

// ============================================================================
// SPACING
// ============================================================================

export const spacing = {
  xs: '8px',
  sm: '16px',
  md: '24px',
  lg: '32px',
  xl: '40px',
  touchTarget: '48px',
  buttonHeight: '56px',
  cardPadding: '16px',
  inputPadding: '12px 16px',
};

// ============================================================================
// BORDER RADIUS
// ============================================================================

export const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  pill: '9999px',
  // Legacy aliases
  card: '16px',
  button: '12px',
  chip: '20px',
  input: '12px',
};

// ============================================================================
// ICON SIZES
// ============================================================================

export const iconSize = {
  sm: '16px',
  md: '20px',
  lg: '24px',
  hero: '32px',
};

// ============================================================================
// STROKE WIDTH
// ============================================================================

export const strokeWidth = {
  standard: '1.5px',
  emphasis: '2px',
};

// ============================================================================
// SHADOWS / ELEVATION
// ============================================================================

export const shadows = {
  none: 'none',
  // Layered evergreen-tinted shadows: a tight contact shadow plus a soft ambient one.
  card: '0 1px 2px rgba(52, 76, 61, 0.06), 0 4px 14px -4px rgba(52, 76, 61, 0.10)',
  elevated: '0 2px 4px rgba(52, 76, 61, 0.06), 0 12px 28px -8px rgba(52, 76, 61, 0.18)',
  hover: '0 2px 4px rgba(52, 76, 61, 0.08), 0 10px 24px -6px rgba(52, 76, 61, 0.16)',
  modal: '0 -8px 32px rgba(52, 76, 61, 0.16)',
};

export const elevation = shadows;

// ============================================================================
// MOTION
// ============================================================================

export const motion = {
  duration: {
    fast: '150ms',
    default: '200ms',
    slow: '300ms',
    modal: '280ms',
    drawer: '280ms',
    loading: '1400ms',
  },

  easing: {
    default: 'ease',
    out: 'ease-out',
    in: 'ease-in',
    inOut: 'ease-in-out',
  },

  buttonPressScale: 0.97,

  standardTransition: 'all 200ms ease',

  confirmationKeyframes: `
    @keyframes logConfirmation {
      0% { transform: scale(0.98); }
      50% { transform: scale(1.02); }
      100% { transform: scale(1); }
    }
  `,

  modalSlideUpKeyframes: `
    @keyframes modalSlideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
  `,

  // Legacy aliases
  transitionDuration: '200ms',
  transitionTiming: 'ease',
  modalOpenDuration: '280ms',
  modalOpenTiming: 'ease-out',
  selectedStateDuration: '150ms',
  confirmationDuration: '300ms',
};

// ============================================================================
// BREAKPOINTS
// ============================================================================

export const breakpoints = {
  xs: '360px',
  sm: '380px',
  md: '414px',
  lg: '768px',
  xl: '1024px',
};

// ============================================================================
// GRID
// ============================================================================

export const grid = {
  categoryGridBelow380: 3,
  categoryGridAbove380: 4,
  presetAmountColumns: 4,
};

// ============================================================================
// MODAL
// ============================================================================

export const modal = {
  maxHeight: '85vh',
  backgroundOverlay: light.overlay,
  borderRadius: '24px 24px 0 0',
};

// ============================================================================
// FORM
// ============================================================================

export const form = {
  borderWidth: strokeWidth.standard,
  placeholderColor: light.textPlaceholder,
};

// ============================================================================
// ACCESSIBILITY
// ============================================================================

export const a11y = {
  minTouchTargetSize: '48px',
  minFontSize: '12px',
  minContrastRatio: '4.5:1',
};

// ============================================================================
// CATEGORY ICONS
// ============================================================================

export const CATEGORY_ICON_NAMES: Record<string, string> = {
  Transport: 'bus',
  Food: 'utensils',
  Airtime: 'smartphone',
  Income: 'wallet',
  Household: 'home',
  Health: 'heart-pulse',
  Utilities: 'lightbulb',
  Shopping: 'shopping-bag',
  Fun: 'ticket',
  Entertainment: 'ticket',
  Savings: 'piggy-bank',
  Other: 'circle-dot',
};

// ============================================================================
// UTILITIES
// ============================================================================

export function withOpacity(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const createBorder = (color: string = light.border): string => {
  if (color.startsWith('rgba')) return `${strokeWidth.standard} solid ${color}`;
  return `${strokeWidth.standard} solid ${color}`;
};

export const surfaceCardStyle = {
  borderRadius: borderRadius.lg,
  border: createBorder(),
  padding: spacing.cardPadding,
  backgroundColor: colors.surface,
  boxShadow: shadows.card,
} as const;

export const buttonTransition = `
  transition: all ${motion.duration.default} ${motion.easing.default};
  &:active {
    transform: scale(${motion.buttonPressScale});
  }
`;

export const themes = { light, dark };

export function getTheme(mode: 'light' | 'dark' = 'light'): ThemeTokens {
  return themes[mode];
}
