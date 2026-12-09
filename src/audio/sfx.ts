// Synthesized sound effects (wooden marimba mallets).
// Neutral feedback: `select` is the same sound for every option, and `hmm` is the same for every Q3 option.
import { getCtx, getMaster, isMuted } from './context';
import { setDucked } from './music';
import { mallet, noise } from './voices';

type Play = (out: AudioNode, t: number) => void;

function play(fn: Play) {
  const ctx = getCtx();
  const master = getMaster();
  if (!ctx || !master || isMuted() || ctx.state !== 'running') return;
  fn(master, ctx.currentTime + 0.005);
}

export const sfx = {
  tap: () => play((o, t) => mallet(o, 784, t, 0.2, 0.15)),
  /** The "added to plate" sound. Identical for every option in Q1/Q2/Q4. */
  select: () => play((o, t) => { mallet(o, 523.25, t, 0.32, 0.35); mallet(o, 783.99, t + 0.06, 0.28, 0.4); }),
  /** Mild "hmm", identical for every Q3 option. */
  hmm: () => play((o, t) => { mallet(o, 440, t, 0.24, 0.35); mallet(o, 392, t + 0.12, 0.22, 0.45); }),
  next: () => play((o, t) => { mallet(o, 587.33, t, 0.24, 0.25); mallet(o, 880, t + 0.07, 0.24, 0.3); }),
  celebrate() {
    setDucked(true);
    play((o, t) => {
      [349.23, 440, 523.25, 698.46, 880, 1046.5].forEach((f, i) => mallet(o, f, t + i * 0.08, 0.32, 0.6));
      [698.46, 880, 1046.5].forEach((f) => mallet(o, f, t + 0.6, 0.22, 1.2));
    });
    window.setTimeout(() => setDucked(false), 1800);
  },
  catch: () => play((o, t) => mallet(o, 1046.5, t, 0.24, 0.18)),
  splat: () => play((o, t) => { noise(o, t, 0.16, 0.45, 'lowpass', 600); mallet(o, 110, t, 0.4, 0.25); }),
  gameEnd: () => play((o, t) => [523.25, 587.33, 698.46, 880, 698.46, 1046.5].forEach((f, i) => mallet(o, f, t + i * 0.1, 0.3, 0.5))),
};
