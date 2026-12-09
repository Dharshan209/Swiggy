// Background loop, synthesized: a bouncy marimba groove (F major pentatonic) with a soft bass and a light shaker,
// behind a gentle low-pass. Loops seamlessly via look-ahead scheduling on the audio clock.
import { getCtx, getMaster, isMuted, onMuteChange } from './context';
import { mallet, noise } from './voices';

const MUSIC_VOLUME = 0.12;
const STEP = 0.28; // seconds per step
const FILTER_HZ = 2400;

const SCALE = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99]; // F G A C D F' G'
const MELODY = [
  0, -1, 2, 3, 4, -1, 3, 2, 0, 2, 3, 5, 4, -1, -1, -1,
  3, -1, 4, 5, 6, -1, 5, 4, 3, 2, 0, 2, 3, -1, -1, -1,
]; // -1 = rest
const BASS = [87.31, 73.42, 58.27, 65.41]; // F, D, Bb, C (one per 8 steps)

function playStep(out: AudioNode, i: number, t: number) {
  const n = MELODY[i % MELODY.length];
  if (n >= 0) mallet(out, SCALE[n], t, 0.55, 0.45);
  if (i % 4 === 0) mallet(out, BASS[Math.floor(i / 8) % BASS.length], t, 0.9, 0.7);
  if (i % 4 === 2) noise(out, t, 0.04, 0.12, 'highpass', 6000);
}

let gain: GainNode | null = null;
let timer: number | undefined;
let nextTime = 0;
let step = 0;
let running = false;
let ducked = false;

function ensureGraph() {
  const ctx = getCtx();
  const master = getMaster();
  if (!ctx || !master || gain) return;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = FILTER_HZ;
  gain = ctx.createGain();
  gain.gain.value = ducked ? MUSIC_VOLUME * 0.25 : MUSIC_VOLUME;
  gain.connect(filter);
  filter.connect(master);
}

function schedule() {
  const ctx = getCtx();
  if (!ctx || !gain) return;
  while (nextTime < ctx.currentTime + 1.5) {
    playStep(gain, step, nextTime);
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
