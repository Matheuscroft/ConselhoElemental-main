/**
 * Keeps a copy of the app on the device (see `service-worker-source.ts`) so it
 * opens with no connection. Production builds only: the dev server has no `/sw.js`.
 * A failure here only means the app needs the network to open, as before.
 */
export function registerServiceWorker(surface: Window = window) {
  if (!import.meta.env.PROD || !('serviceWorker' in surface.navigator)) return;
  const register = () => { void surface.navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}); };
  if (surface.document.readyState === 'complete') register();
  else surface.addEventListener('load', register, { once: true });
}
