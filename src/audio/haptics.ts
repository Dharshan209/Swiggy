/** Silently no-ops when unsupported (iPhone) or when the user prefers reduced motion. */
export function vibrate(ms: number) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(ms);
  } catch { /* ignore */ }
}
