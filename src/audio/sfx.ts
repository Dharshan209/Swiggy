// Synthesized sound effects. Same sound for every option within a question (neutral feedback).
import { getCtx, getMaster, isMuted } from './context';
import { setDucked } from './music';

interface ToneOpts {
  freq: number;
  start?: number;
  dur?: number;
  type?: OscillatorType;
  vol?: number;
  slideTo?: number;
}

function tone({ freq, start = 0, dur = 0.15, type = 'sine', vol = 0.25, slideTo }: ToneOpts) {
  const ctx = getCtx();
  const master = getMaster();
  if (!ctx || !master || isMuted() || ctx.state !== 'running') return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, vol: number) {
  const ctx = getCtx();
  const master = getMaster();
  if (!ctx || !master || isMuted() || ctx.state !== 'running') return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(ctx.currentTime + start);
}

export const sfx = {
  tap() { tone({ freq: 520, dur: 0.07, type: 'triangle', vol: 0.18 }); },
  /** The "added to plate" pop. Identical for every option in Q1/Q2/Q4. */
  select() { tone({ freq: 440, slideTo: 880, dur: 0.12, type: 'sine', vol: 0.28 }); },
  /** Mild "hmm", identical for every Q3 option. */
  hmm() { tone({ freq: 330, slideTo: 260, dur: 0.22, type: 'triangle', vol: 0.22 }); },
  next() { tone({ freq: 392, dur: 0.08, type: 'triangle', vol: 0.2 }); tone({ freq: 523, start: 0.07, dur: 0.1, type: 'triangle', vol: 0.2 }); },
  celebrate() {
    setDucked(true);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, start: i * 0.12, dur: 0.3, type: 'triangle', vol: 0.3 }));
    tone({ freq: 1046.5, start: 0.55, dur: 0.6, type: 'sine', vol: 0.22 });
    window.setTimeout(() => setDucked(false), 1800);
  },
  catch() { tone({ freq: 700, slideTo: 1100, dur: 0.08, type: 'square', vol: 0.12 }); },
  splat() { noise(0, 0.18, 0.5); tone({ freq: 180, slideTo: 80, dur: 0.18, type: 'sawtooth', vol: 0.15 }); },
  gameEnd() { [784, 659, 523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, start: i * 0.11, dur: 0.18, type: 'triangle', vol: 0.28 })); },
};
