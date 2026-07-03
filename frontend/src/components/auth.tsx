/**
 * Auth Screen - Login or Create Account
 * User can choose to log in with existing account or create a new one
 */
'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { resetTransactionsCache } from '@/lib/use-transactions';
import { colors, typography, spacing, borderRadius } from '@/lib/theme';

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

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: colors.background }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '360px',
        }}
      >
        {/* Header */}
        <h1
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: '32px',
            fontWeight: typography.fontWeight.regular,
            color: colors.textPrimary,
            textAlign: 'center',
            marginBottom: spacing.lg,
          }}
        >
          kiasi
        </h1>

        {/* Mode Toggle */}
        <div
          style={{
            display: 'flex',
            gap: spacing.sm,
            marginBottom: spacing.lg,
            borderBottom: `1.5px solid ${colors.divider}`,
            paddingBottom: spacing.md,
          }}
        >
          <button
            onClick={() => {
              setMode('login');
              setError('');
              setPasswordConfirm('');
            }}
            style={{
              flex: 1,
              padding: `${spacing.sm} 0`,
              border: 'none',
              backgroundColor: 'transparent',
              fontFamily: typography.fontFamily.body,
              fontSize: '14px',
              fontWeight: typography.fontWeight.medium,
              color: mode === 'login' ? colors.textPrimary : colors.textSecondary,
              cursor: 'pointer',
              borderBottom: mode === 'login' ? `2px solid ${colors.textPrimary}` : 'none',
              marginBottom: '-8px',
            }}
          >
            log in
          </button>
          <button
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            style={{
              flex: 1,
              padding: `${spacing.sm} 0`,
              border: 'none',
              backgroundColor: 'transparent',
              fontFamily: typography.fontFamily.body,
              fontSize: '14px',
              fontWeight: typography.fontWeight.medium,
              color: mode === 'signup' ? colors.textPrimary : colors.textSecondary,
              cursor: 'pointer',
              borderBottom: mode === 'signup' ? `2px solid ${colors.textPrimary}` : 'none',
              marginBottom: '-8px',
            }}
          >
            create account
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={mode === 'login' ? handleLogin : handleSignup}
          style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}
        >
          {/* Username Input */}
          <div>
            <input
              type="text"
              placeholder="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-label="Username"
              style={{
                width: '100%',
                padding: `${spacing.sm} ${spacing.md}`,
                borderRadius: '12px',
                border: `1.5px solid ${colors.border}`,
                fontFamily: typography.fontFamily.body,
                fontSize: '14px',
                color: colors.textPrimary,
                backgroundColor: colors.surfaceInset,
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Password Input */}
          <div>
            <input
              type="password"
              placeholder="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Password"
              style={{
                width: '100%',
                padding: `${spacing.sm} ${spacing.md}`,
                borderRadius: '12px',
                border: `1.5px solid ${colors.border}`,
                fontFamily: typography.fontFamily.body,
                fontSize: '14px',
                color: colors.textPrimary,
                backgroundColor: colors.surfaceInset,
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Confirm Password (only for signup) */}
          {mode === 'signup' && (
            <div>
              <input
                type="password"
                placeholder="confirm password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                aria-label="Confirm password"
                style={{
                  width: '100%',
                  padding: `${spacing.sm} ${spacing.md}`,
                  borderRadius: '12px',
                  border: `1.5px solid ${colors.border}`,
                  fontFamily: typography.fontFamily.body,
                  fontSize: '14px',
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceInset,
                  boxSizing: 'border-box',
                }}
              />
            </div>
          )}

          {/* Error Message */}
          {error && (
            <p
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: '13px',
                color: colors.statusError,
                backgroundColor: colors.statusErrorSurface,
                padding: spacing.sm,
                borderRadius: borderRadius.sm,
                margin: 0,
              }}
            >
              {error}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              padding: `${spacing.md} ${spacing.lg}`,
              borderRadius: '12px',
              backgroundColor: colors.fillPrimary,
              color: colors.textOnPrimary,
              border: 'none',
              fontFamily: typography.fontFamily.body,
              fontSize: '14px',
              fontWeight: typography.fontWeight.medium,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1,
              transition: 'all 200ms ease',
              minHeight: '48px',
            }}
          >
            {isLoading ? (mode === 'login' ? 'logging in...' : 'creating account...') : (mode === 'login' ? 'log in' : 'create account')}
          </button>
        </form>

        {/* Info Text */}
        <p
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: '12px',
            color: colors.textSecondary,
            textAlign: 'center',
            marginTop: spacing.lg,
            opacity: 0.7,
          }}
        >
          {mode === 'login' ? 'no account? switch to create account above' : 'already have an account? switch to log in above'}
        </p>
      </div>
    </div>
  );
}
