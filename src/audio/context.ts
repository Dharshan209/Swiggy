// One shared AudioContext + master gain, with a persisted mute flag.

const MUTE_KEY = 'tortu_muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = (() => {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
})();
const listeners = new Set<(m: boolean) => void>();

export function getCtx(): AudioContext | null { return ctx; }
export function getMaster(): GainNode | null { return master; }
export function isMuted(): boolean { return muted; }
export function onMuteChange(fn: (m: boolean) => void) { listeners.add(fn); }

/** Create (once) and resume the context. Must be called from a user gesture. */
export function unlockContext(): AudioContext | null {
  if (!ctx) {
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) void ctx.suspend();
      else if (!muted) void ctx.resume();
    });
  }
  if (ctx.state === 'suspended' && !muted) void ctx.resume();
  return ctx;
}

export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* ignore */ }
  if (ctx && master) {
    master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02);
    if (!m && ctx.state === 'suspended') void ctx.resume();
  }
  listeners.forEach((fn) => fn(m));
}
