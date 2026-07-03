/**
 * Service Worker Registration and Update Handler
 * Handles registration, update checking, and automatic reload on new version
 */

export function registerServiceWorker() {
  if (typeof window === 'undefined') {
    return;
  }

  // Check if service workers are supported
  if (!('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', async () => {
    try {
      let hasReloadedForUpdate = false;
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      // Check for updates periodically
      setInterval(() => {
        registration.update();
      }, 60000); // Check every 60 seconds

      // Listen for new service worker waiting
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;

        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // Fix issue 1: activate the fresh service worker automatically and reload once to avoid stale app chunks.
            newWorker.postMessage({ type: 'SKIP_WAITING' });

            navigator.serviceWorker.addEventListener('controllerchange', () => {
              if (!hasReloadedForUpdate) {
                hasReloadedForUpdate = true;
                window.location.reload();
              }
            });
          }
        });
      });

    } catch (error) {
      // Registration failed silently
    }
  });
}
