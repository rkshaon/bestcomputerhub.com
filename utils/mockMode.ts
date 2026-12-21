// File: /utils/mockMode.ts

/**
 * The `?mock` query param / `techcore_mock_mode` localStorage flag only ever
 * takes effect in a dev build. A production build can never satisfy
 * `import.meta.dev` (it's replaced with `false` and dead-code-eliminated at
 * build time), so appending `?mock` to a live URL no longer bypasses the
 * real backend (#298).
 */
export function isMockModeEnabled(): boolean {
  if (!import.meta.dev) return false;
  if (typeof window === 'undefined') return false;
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.has('mock') || localStorage.getItem('techcore_mock_mode') === 'true';
}
