import { isApp } from './native.js';

/** Lets the website open without internet. The Android app has the page inside it already. */
export function workOffline() {
  if (isApp || !('serviceWorker' in navigator) || !globalThis.isSecureContext || location.protocol === 'file:') return;
  // Someone may have saved just the page and be serving it without its worker. It works the same.
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
