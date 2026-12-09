// Soft pentatonic background loop: triangle wave through a gentle low-pass. All synthesized.
import { getCtx, getMaster, isMuted, onMuteChange } from './context';

const MUSIC_VOLUME = 0.12;
const STEP = 0.55; // seconds per step (slow)
// C major pentatonic (C D E G A), 16-step melody, 0 = rest
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const MELODY = [0, 2, 3, 2, 4, 3, 2, -1, 1, 2, 3, 5, 4, 3, 2, -1];

let gain: GainNode | null = null;
let filter: BiquadFilterNode | null = null;
let timer: number | undefined;
let nextTime = 0;
let step = 0;
let running = false;
let ducked = false;

function ensureGraph() {
  const ctx = getCtx();
  const master = getMaster();
  if (!ctx || !master || gain) return;
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  gain = ctx.createGain();
  gain.gain.value = MUSIC_VOLUME;
  gain.connect(filter);
  filter.connect(master);
}

function playNote(freq: number, t: number) {
  const ctx = getCtx();
  if (!ctx || !gain) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, t + STEP * 1.6);
  o.connect(g);
  g.connect(gain);
  o.start(t);
  o.stop(t + STEP * 1.7);
}

function schedule() {
  const ctx = getCtx();
  if (!ctx) return;
  // Look-ahead scheduling on the audio clock keeps the loop seamless.
  while (nextTime < ctx.currentTime + 1.5) {
    const n = MELODY[step % MELODY.length];
    if (n >= 0) playNote(SCALE[n], nextTime);
    nextTime += STEP;
    step++;
  }
}

export function startMusic() {
  if (running || isMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;
  ensureGraph();
  running = true;
  nextTime = ctx.currentTime + 0.1;
  schedule();
  timer = window.setInterval(schedule, 400);
}

export function stopMusic() {
  running = false;
  window.clearInterval(timer);
}

export function setDucked(d: boolean) {
  ducked = d;
  const ctx = getCtx();
  if (gain && ctx) gain.gain.setTargetAtTime(d ? MUSIC_VOLUME * 0.25 : MUSIC_VOLUME, ctx.currentTime, 0.15);
}
export function isDucked() { return ducked; }

onMuteChange((m) => {
  if (m) stopMusic();
  else if (getCtx()) startMusic();
});
