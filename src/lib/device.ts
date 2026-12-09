// One response per phone: device id + submitted flag, kept in localStorage AND a first-party cookie.

const ID_KEY = 'tortu_device_id';
const SUBMITTED_KEY = 'tortu_submitted';
const ONE_YEAR = 60 * 60 * 24 * 365;

function lsGet(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return null; }
}
function lsSet(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* storage blocked */ }
}
function cookieGet(k: string): string | null {
  const m = document.cookie.split('; ').find((c) => c.startsWith(`${k}=`));
  return m ? decodeURIComponent(m.slice(k.length + 1)) : null;
}
function cookieSet(k: string, v: string) {
  document.cookie = `${k}=${encodeURIComponent(v)}; max-age=${ONE_YEAR}; path=/; SameSite=Lax`;
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

/** Reuse whichever of localStorage/cookie exists, and keep both in sync. */
export function getDeviceId(): string {
  const id = lsGet(ID_KEY) ?? cookieGet(ID_KEY) ?? uuid();
  lsSet(ID_KEY, id);
  cookieSet(ID_KEY, id);
  return id;
}

export function hasSubmitted(): boolean {
  return lsGet(SUBMITTED_KEY) === '1' || cookieGet(SUBMITTED_KEY) === '1';
}

export function markSubmitted() {
  lsSet(SUBMITTED_KEY, '1');
  cookieSet(SUBMITTED_KEY, '1');
}

/** Light, non-identifying fingerprint: SHA-256 of UA + screen + timezone + language + platform. */
export async function computeFpHash(): Promise<string> {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const raw = [
    nav.userAgent,
    `${screen.width}x${screen.height}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    nav.language,
    nav.userAgentData?.platform ?? nav.platform,
  ].join('|');
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // crypto.subtle is unavailable on insecure origins; fall back to a simple hash (analysis only).
    let h = 5381;
    for (let i = 0; i < raw.length; i++) h = ((h << 5) + h + raw.charCodeAt(i)) | 0;
    return `fallback-${(h >>> 0).toString(16)}`;
  }
}
