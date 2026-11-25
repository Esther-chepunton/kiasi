/**
 * Kiasi UI kit: the few building blocks every screen shares, so depth, type and motion
 * stay consistent. Colours come from the theme tokens only.
 */
'use client';

import { animate, motion, useInView, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import {
  AlertTriangle,
  Briefcase,
  Bus,
  Calendar,
  CalendarCheck,
  ChartPie,
  CircleDot,
  Coins,
  Flag,
  Landmark,
  Shield,
  Store,
  TrendingUp,
  Undo2,
  User,
  Users,
  Wrench,
  Zap,
  HeartPulse,
  Home,
  Lightbulb,
  PiggyBank,
  ShoppingBag,
  Smartphone,
  Ticket,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { getCategoryColor } from '@/lib/category-colors';
import { borderRadius, CATEGORY_ICON_NAMES, colors, shadows, spacing, typography } from '@/lib/theme';

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

/** Standard easing: quick start, gentle settle. */
export const EASE = [0.22, 1, 0.36, 1] as const;

export const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
};

/** Container that reveals its <StaggerItem> children one after another on first view. */
export function Stagger({
  children,
  delay = 0,
  gap = 0.045,
  style,
  className,
}: {
  children: ReactNode;
  delay?: number;
  gap?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : 'hidden'}
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, style, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={fadeUp} style={style} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

type CardProps = HTMLMotionProps<'div'> & {
  tone?: 'light' | 'dark';
  padding?: string;
  interactive?: boolean;
};

/** Raised surface: 1px border, layered shadow, fades up on first render. */
export function Card({ tone = 'light', padding = spacing.md, interactive = false, style, children, ...rest }: CardProps) {
  const reduce = useReducedMotion();
  const dark = tone === 'dark';
  return (
    <motion.div
      variants={fadeUp}
      initial={reduce ? false : 'hidden'}
      animate="show"
      whileHover={interactive && !reduce ? { y: -2, boxShadow: shadows.hover } : undefined}
      style={{
        backgroundColor: dark ? colors.surfaceDark : colors.surface,
        color: dark ? colors.textOnDark : colors.textPrimary,
        border: `1px solid ${dark ? 'rgba(191, 207, 187, 0.10)' : colors.border}`,
        borderRadius: borderRadius.lg,
        boxShadow: shadows.card,
        padding,
        ...style,
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Small uppercase label used above figures and sections. */
export function Eyebrow({ children, onDark = false, style }: { children: ReactNode; onDark?: boolean; style?: CSSProperties }) {
  return (
    <p
      style={{
        fontFamily: typography.fontFamily.body,
        fontSize: '12px',
        fontWeight: typography.fontWeight.medium,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: onDark ? colors.textSecondaryOnDark : colors.textMuted,
        margin: 0,
        ...style,
      }}
    >
      {children}
    </p>
  );
}

/** Section title row with an optional action on the right. */
export function SectionHeader({ title, action, style }: { title: string; action?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: '12px', ...style }}>
      <h2
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: '15px',
          fontWeight: typography.fontWeight.semibold,
          letterSpacing: 0,
          textTransform: 'none',
          color: colors.textPrimary,
          margin: 0,
        }}
      >
        {title}
      </h2>
      {action}
    </div>
  );
}

/** Page title block used at the top of every tab. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.md }}>
      <div>
        <h1 style={{ fontFamily: typography.fontFamily.brand, fontSize: '28px', fontWeight: 600, color: colors.textPrimary, lineHeight: 1.15, margin: 0 }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', color: colors.textSecondary, marginTop: '6px' }}>{subtitle.charAt(0).toUpperCase() + subtitle.slice(1)}</p>
        )}
      </div>
      {right}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

const KES = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 });

export function formatKes(value: number): string {
  return KES.format(Math.round(value));
}

/** Animated number: counts up from 0 the first time it scrolls into view. */
export function CountUp({ value, duration = 0.9 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    if (!inView) return;
    const controls = animate(0, value, { duration, ease: EASE, onUpdate: v => setShown(v) });
    return () => controls.stop();
  }, [value, inView, reduce, duration]);

  return <span ref={ref}>{formatKes(shown)}</span>;
}

/** A money figure with a small currency code and tabular digits. */
export function Money({
  value,
  size = 15,
  sign,
  currency = true,
  countUp = false,
  color,
  weight = 500,
}: {
  value: number;
  size?: number;
  sign?: '+' | '-' | '';
  currency?: boolean;
  countUp?: boolean;
  color?: string;
  weight?: number;
}) {
  return (
    <span
      style={{
        fontFamily: typography.fontFamily.body,
        fontVariantNumeric: 'tabular-nums',
        fontSize: `${size}px`,
        fontWeight: weight,
        color: color ?? 'inherit',
        whiteSpace: 'nowrap',
        letterSpacing: size >= 28 ? '-0.02em' : 0,
      }}
    >
      {currency && (
        <span style={{ fontSize: `${Math.max(11, Math.round(size * 0.42))}px`, fontWeight: 500, opacity: 0.7, marginRight: '0.3em', letterSpacing: '0.04em' }}>
          KES
        </span>
      )}
      {sign === '-' ? '−' : sign}
      {countUp ? <CountUp value={value} /> : formatKes(value)}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const ICONS: Record<string, LucideIcon> = {
  bus: Bus,
  utensils: Utensils,
  smartphone: Smartphone,
  wallet: Wallet,
  home: Home,
  'heart-pulse': HeartPulse,
  lightbulb: Lightbulb,
  'shopping-bag': ShoppingBag,
  ticket: Ticket,
  'piggy-bank': PiggyBank,
  'circle-dot': CircleDot,
  calendar: Calendar,
  'calendar-check': CalendarCheck,
  zap: Zap,
  shield: Shield,
  'alert-triangle': AlertTriangle,
  users: Users,
  user: User,
  briefcase: Briefcase,
  wrench: Wrench,
  store: Store,
  landmark: Landmark,
  undo: Undo2,
  'trending-up': TrendingUp,
  flag: Flag,
  coins: Coins,
  'chart-pie': ChartPie,
};

/** Render a named icon from the data layer (spending types, income sources, milestones). */
export function Glyph({ name, size = 18, strokeWidth = 1.75, style }: { name?: string; size?: number; strokeWidth?: number; style?: CSSProperties }) {
  const Icon = (name && ICONS[name]) || CircleDot;
  return <Icon size={size} strokeWidth={strokeWidth} style={style} aria-hidden />;
}

export function categoryIcon(name?: string | null): LucideIcon {
  return ICONS[CATEGORY_ICON_NAMES[name || 'Other'] || 'circle-dot'] || CircleDot;
}

/** Category glyph in a softly tinted rounded square. */
export function CategoryIcon({ name, size = 36, income = false }: { name?: string | null; size?: number; income?: boolean }) {
  const Icon = income ? Wallet : categoryIcon(name);
  const tint = income ? colors.accent : getCategoryColor(name || 'Other');
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: '10px',
        backgroundColor: hexToRgba(tint, 0.16),
        color: colors.textPrimary,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={1.75} />
    </span>
  );
}

function hexToRgba(color: string, alpha: number): string {
  if (!color.startsWith('#') || color.length !== 7) return color;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

type ButtonProps = HTMLMotionProps<'button'> & { variant?: 'primary' | 'secondary' | 'ghost'; block?: boolean };

export function Button({ variant = 'primary', block = false, style, children, disabled, ...rest }: ButtonProps) {
  const reduce = useReducedMotion();
  const base: CSSProperties = {
    minHeight: '44px',
    padding: '0 18px',
    borderRadius: borderRadius.button,
    fontFamily: typography.fontFamily.body,
    fontSize: '14px',
    fontWeight: typography.fontWeight.medium,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: block ? '100%' : undefined,
    opacity: disabled ? 0.6 : 1,
    transition: 'background-color 150ms ease, border-color 150ms ease',
  };
  const look: Record<string, CSSProperties> = {
    primary: { backgroundColor: colors.fillPrimary, color: colors.textOnPrimary, border: 'none', boxShadow: shadows.card },
    secondary: { backgroundColor: colors.surface, color: colors.textPrimary, border: `1px solid ${colors.borderStrong}` },
    ghost: { backgroundColor: 'transparent', color: colors.textPrimary, border: 'none' },
  };
  return (
    <motion.button
      whileTap={disabled || reduce ? undefined : { scale: 0.98 }}
      disabled={disabled}
      style={{ ...base, ...look[variant], ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/** Placeholder block shown while data loads (avoids blank screens and layout jumps). */
export function Skeleton({ height = 16, width = '100%', style }: { height?: number | string; width?: number | string; style?: CSSProperties }) {
  return <div className="k-skeleton" style={{ height, width, ...style }} aria-hidden />;
}
