import { isMuted, setMuted, unlockContext } from './context';
import { startMusic, setDucked } from './music';

export { sfx } from './sfx';
export { vibrate } from './haptics';
export { isMuted, setDucked };

/** Call from the Start tap: creates/resumes the AudioContext and starts the background loop. */
export function startAudio() {
  if (!unlockContext()) return;
  startMusic();
}

/** Returns the new muted state. */
export function toggleMute(): boolean {
  const next = !isMuted();
  // Unmuting is a user gesture: make sure the context exists and is running.
  if (!next) unlockContext();
  setMuted(next);
  return next;
}
