/**
 * Authentication utilities for token validation and routing.
 */
import { AUTH_TOKEN_KEY, readStorage, removeStorage } from '@/lib/api';

interface JWTPayload {
  exp: number;
  iat: number;
  [key: string]: unknown;
}

export function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || typeof window === 'undefined') return null;

    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');
    return JSON.parse(window.atob(padded));
  } catch (error) {
    console.error('JWT decode failed', error);
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) return true;

  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

export function getAuthStage(): 'auth' | 'dashboard' {
  // Fix issue 2: onboarding is now an entry animation, so auth routing only checks token validity after it finishes.
  const token = readStorage(AUTH_TOKEN_KEY);
  if (!token) return 'auth';

  if (isTokenExpired(token)) {
    removeStorage(AUTH_TOKEN_KEY);
    return 'auth';
  }

  return 'dashboard';
}

export function logout(): void {
  removeStorage(AUTH_TOKEN_KEY);
}
