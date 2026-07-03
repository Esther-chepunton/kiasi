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
import { colors } from '@/lib/theme';
import { getAuthStage } from '@/lib/auth-utils';

type AuthStage = 'onboarding' | 'auth' | 'dashboard' | 'loading';

export default function HomePage() {
  const [stage, setStage] = useState<AuthStage>('loading');

  useEffect(() => {
    // Fix issue 10: Only show onboarding for first-time users
    // Check if user has already seen the onboarding animation
    const hasSeenOnboarding = localStorage.getItem('kiasi_onboarding_seen') === 'true';
    
    if (hasSeenOnboarding) {
      // Skip onboarding for returning users
      setStage(getAuthStage());
    } else {
      // Show onboarding for first-time users
      setStage('onboarding');
    }
  }, []);

  useEffect(() => {
    // Listen for storage changes (e.g., logout from another tab)
    const handleStorageChange = () => {
      if (stage !== 'onboarding') {
        const newStage = getAuthStage();
        setStage(newStage);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [stage]);

  const handleOnboardingComplete = () => {
    // Fix issue 10: Mark onboarding as seen so it doesn't show again
    localStorage.setItem('kiasi_onboarding_seen', 'true');
    // After the 3 second entry animation, route by current token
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

  if (stage === 'loading') {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: colors.background, color: colors.textSecondary }}
      >
        Loading...
      </div>
    );
  }

  return (
    <>
      {stage === 'onboarding' && <Onboarding onComplete={handleOnboardingComplete} />}
      {stage === 'auth' && <Auth onAuthComplete={handleAuthComplete} />}
      {stage === 'dashboard' && <Dashboard onLogout={handleLogout} />}
    </>
  );
}
