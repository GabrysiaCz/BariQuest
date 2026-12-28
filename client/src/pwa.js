import { registerSW } from 'virtual:pwa-register';

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new CustomEvent('bq:offline-ready'));
    },
    onRegisteredSW(swUrl) {
      console.info('[pwa] Service Worker registered:', swUrl);
    },
    onRegisterError(error) {
      console.warn('[pwa] Service Worker registration failed:', error);
    },
  });
}
