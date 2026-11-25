/**
 * Auth Screen - Login or Create Account
 * User can choose to log in with existing account or create a new one
 */
'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChartPie, FileText, TrendingUp } from 'lucide-react';
import { Button, Card, EASE, Stagger, StaggerItem } from '@/components/ui';
import { apiClient } from '@/lib/api';
import { resetTransactionsCache } from '@/lib/use-transactions';
import { colors, typography, borderRadius, shadows } from '@/lib/theme';

interface AuthProps {
  onAuthComplete: () => void;
}

export function Auth({ onAuthComplete }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const reduce = useReducedMotion();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    setIsLoading(true);
    setError('');

    try {
      await apiClient.login(username, password);
      // Fix issue 4: clear stale shared transaction data before entering the dashboard after login.
      resetTransactionsCache();
      // Token is already stored by apiClient.login()
      onAuthComplete();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed. Check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemo = async () => {
    setIsLoading(true);
    setError('');
    try {
      await apiClient.demoLogin();
      resetTransactionsCache();
      onAuthComplete();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'The demo is waking up. Try again in a few seconds.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !passwordConfirm) return;
    if (password !== passwordConfirm) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await apiClient.register(username, password);
      // Fix issue 4: new accounts start with an empty shared transaction snapshot before dashboard fetch.
      resetTransactionsCache();
      onAuthComplete();
    } catch (err: any) {
      setError(err.message || 'Signup failed. Try another username.');
    } finally {
      setIsLoading(false);
    }
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    type: 'text' | 'password',
    autoComplete: string
  ) => (
    <div>
      <label htmlFor={id} style={{ display: 'block', fontSize: 13, fontWeight: 500, color: colors.textPrimary, marginBottom: 6 }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        style={{
          width: '100%',
          height: 46,
          padding: '0 14px',
          borderRadius: borderRadius.md,
          border: `1px solid ${colors.borderStrong}`,
          backgroundColor: colors.surfaceElevated,
          fontFamily: typography.fontFamily.body,
          fontSize: 15,
          color: colors.textPrimary,
          transition: 'border-color 150ms ease, box-shadow 150ms ease',
        }}
      />
    </div>
  );

  const points = [
    { icon: FileText, title: 'Import M-Pesa statements', text: 'PDF, Excel or CSV, including password-protected files.' },
    { icon: ChartPie, title: 'See where it goes', text: 'Spending by category, week and month, with clear trends.' },
    { icon: TrendingUp, title: 'Plan ahead', text: 'Projections and what-if scenarios based on your own habits.' },
  ];

  return (
    <div className="lg:grid lg:grid-cols-2" style={{ minHeight: '100vh', backgroundColor: colors.background }}>
      {/* Brand panel (desktop) */}
      <aside
        className="hidden lg:flex"
        style={{ flexDirection: 'column', justifyContent: 'space-between', padding: '48px 56px', backgroundColor: colors.surfaceDark, color: colors.textOnDark }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            aria-hidden
            style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.accent, color: colors.surfaceDark, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 17 }}
          >
            k
          </span>
          <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em' }}>kiasi</span>
        </div>

        <div style={{ maxWidth: 440 }}>
          <motion.h2
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.15, letterSpacing: '-0.02em', textTransform: 'none', color: colors.textOnDark, marginBottom: 14 }}
          >
            Know where your money goes.
          </motion.h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: colors.textSecondaryOnDark, marginBottom: 36 }}>
            Kiasi turns your M-Pesa activity into a clear picture of your spending, so you can decide what to change.
          </p>
          <Stagger delay={0.15} gap={0.08} style={{ display: 'grid', gap: 18 }}>
            {points.map(p => {
              const Icon = p.icon;
              return (
                <StaggerItem key={p.title} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <span style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(191, 207, 187, 0.10)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={18} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 600 }}>{p.title}</span>
                    <span style={{ display: 'block', fontSize: 14, color: colors.textSecondaryOnDark, marginTop: 2 }}>{p.text}</span>
                  </span>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>

        <p style={{ fontSize: 12, color: colors.textSecondaryOnDark }}>Your statements are read in memory and never shared.</p>
      </aside>

      {/* Form */}
      <main style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          style={{ width: '100%', maxWidth: 400 }}
        >
          <div className="lg:!hidden" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
            <span
              aria-hidden
              style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.fillPrimary, color: colors.textOnPrimary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}
            >
              k
            </span>
            <span style={{ fontSize: 20, fontWeight: 600 }}>kiasi</span>
          </div>

          <Card padding="28px">
            <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 22 }}>
              {mode === 'login' ? 'Log in to see your spending.' : 'It takes less than a minute.'}
            </p>

            <div role="tablist" aria-label="Account" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 3, borderRadius: borderRadius.md, backgroundColor: colors.fillSecondary, marginBottom: 22 }}>
              {(['login', 'signup'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setError('');
                    setPasswordConfirm('');
                  }}
                  style={{ position: 'relative', minHeight: 38, border: 'none', borderRadius: 9, background: 'none', fontSize: 14, fontWeight: 500, color: mode === m ? colors.textPrimary : colors.textSecondary }}
                >
                  {mode === m && (
                    <motion.span
                      layoutId="auth-tab"
                      transition={{ duration: 0.25, ease: EASE }}
                      style={{ position: 'absolute', inset: 0, borderRadius: 9, backgroundColor: colors.surfaceElevated, boxShadow: shadows.card }}
                    />
                  )}
                  <span style={{ position: 'relative' }}>{m === 'login' ? 'Log in' : 'Create account'}</span>
                </button>
              ))}
            </div>

            <form onSubmit={mode === 'login' ? handleLogin : handleSignup} style={{ display: 'grid', gap: 16 }}>
              {field('username', 'Username', username, setUsername, 'text', 'username')}
              {field('password', 'Password', password, setPassword, 'password', mode === 'login' ? 'current-password' : 'new-password')}
              <AnimatePresence initial={false}>
                {mode === 'signup' && (
                  <motion.div
                    key="confirm"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    style={{ overflow: 'hidden' }}
                  >
                    {field('password-confirm', 'Confirm password', passwordConfirm, setPasswordConfirm, 'password', 'new-password')}
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <p role="alert" style={{ fontSize: 13, color: colors.statusError, backgroundColor: colors.statusErrorSurface, padding: '10px 12px', borderRadius: borderRadius.sm }}>
                  {error}
                </p>
              )}

              <Button type="submit" block disabled={isLoading} style={{ minHeight: 48, marginTop: 4 }}>
                {isLoading ? (mode === 'login' ? 'Logging in…' : 'Creating account…') : mode === 'login' ? 'Log in' : 'Create account'}
                {!isLoading && <ArrowRight size={16} aria-hidden />}
              </Button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '22px 0 16px', color: colors.textMuted, fontSize: 12 }}>
              <span style={{ flex: 1, height: 1, backgroundColor: colors.divider }} />
              or
              <span style={{ flex: 1, height: 1, backgroundColor: colors.divider }} />
            </div>

            <Button type="button" variant="secondary" block onClick={handleDemo} disabled={isLoading} style={{ minHeight: 48 }}>
              Explore the demo account
            </Button>
            <p style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 10, lineHeight: 1.5 }}>
              Three months of made-up M-Pesa activity. No sign-up needed.
            </p>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
