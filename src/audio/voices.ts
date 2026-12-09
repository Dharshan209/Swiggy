// Small synthesized instruments shared by the music loop and the sound effects.
import { getCtx } from './context';

/** Additive pluck: a sine fundamental plus partials (ratio, level), with a fast attack and an exponential decay. */
export function pluck(
  dest: AudioNode,
  freq: number,
  t: number,
  { decay = 0.6, vol = 0.3, partials = [[1, 1]] as [number, number][], type = 'sine' as OscillatorType } = {},
) {
  const ctx = getCtx();
  if (!ctx) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(dest);
  for (const [ratio, level] of partials) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq * ratio;
    const pg = ctx.createGain();
    // Upper partials die away faster, like a struck bar.
    pg.gain.setValueAtTime(level, t);
    if (ratio > 1) pg.gain.exponentialRampToValueAtTime(0.0001, t + decay / (1 + ratio * 0.6));
    o.connect(pg);
    pg.connect(g);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

/** Wooden mallet (marimba-like). */
export const mallet = (dest: AudioNode, f: number, t: number, vol = 0.3, decay = 0.5) =>
  pluck(dest, f, t, { vol, decay, partials: [[1, 1], [4, 0.3], [9.9, 0.06]] });

/** Short filtered noise burst (shaker or splat). */
export function noise(dest: AudioNode, t: number, dur: number, vol: number, type: BiquadFilterType = 'lowpass', freq = 900) {
  const ctx = getCtx();
  if (!ctx) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(t);
}
