/**
 * Layout
 */
'use client';

import { useEffect } from 'react';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { registerServiceWorker } from '@/lib/sw-register';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Register service worker for caching and updates
    registerServiceWorker();
  }, []);

  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
