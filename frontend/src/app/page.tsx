/**
 * Main App Page - Authentication Router
 * Handles: Onboarding → Auth → Dashboard routing with token validation
 *
 * Flow:
 * 1. First time: Onboarding → Auth → Dashboard
 * 2. Returning with valid token: Dashboard
 * 3. Returning with expired token: Auth
 * 4. After logout: Auth
 */
'use client';

import { useState, useEffect } from 'react';
import { Onboarding } from '@/components/onboarding';
import { Auth } from '@/components/auth';
import { Dashboard } from '@/components/dashboard';
import { getAuthStage } from '@/lib/auth-utils';

type AuthStage = 'onboarding' | 'auth' | 'dashboard';

function resolveInitialStage(): AuthStage {
  try {
    const hasSeenOnboarding = localStorage.getItem('kiasi_onboarding_seen') === 'true';
    if (!hasSeenOnboarding) {
      return 'onboarding';
    }
    return getAuthStage();
  } catch (error) {
    console.error('Auth bootstrap failed — falling back to login', error);
    return 'auth';
  }
}

export default function HomePage() {
  // Decided after mount: localStorage only exists in the browser, so reading it during the
  // first render made the server and browser HTML differ (React errors #418/#423).
  const [stage, setStage] = useState<AuthStage | null>(null);

  useEffect(() => {
    setStage(resolveInitialStage());
  }, []);

  useEffect(() => {
    // Listen for storage changes (e.g., logout from another tab)
    const handleStorageChange = () => {
      if (stage && stage !== 'onboarding') {
        const newStage = getAuthStage();
        setStage(newStage);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [stage]);

  const handleOnboardingComplete = () => {
    try {
      localStorage.setItem('kiasi_onboarding_seen', 'true');
    } catch (error) {
      console.error('Could not persist onboarding flag', error);
    }
    setStage(getAuthStage());
  };

  const handleAuthComplete = () => {
    // User successfully logged in/created account
    // Token is stored in localStorage by apiClient.login()
    // Navigate to dashboard
    setStage('dashboard');
  };

  const handleLogout = () => {
    // User clicked logout in dashboard
    // Token is cleared, navigate to auth screen
    // onboarded flag remains set
    setStage('auth');
  };

  return (
    <>
      {stage === 'onboarding' && <Onboarding onComplete={handleOnboardingComplete} />}
      {stage === 'auth' && <Auth onAuthComplete={handleAuthComplete} />}
      {stage === 'dashboard' && <Dashboard onLogout={handleLogout} />}
    </>
  );
}
