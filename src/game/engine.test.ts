import { describe, expect, it } from 'vitest';
import { ROUND_SECONDS, createState, setTortuX, stepGame } from './engine';

describe('game engine', () => {
  it('food on Tortu scores +1, oil scores -1 (never below 0)', () => {
    const s = createState(300, 400);
    s.spawnIn = 99;
    setTortuX(s, 150);
    s.items.push({ x: 150, y: 360, vy: 100, kind: 'food', icon: 0 });
    expect(stepGame(s, 0.016).caught).toBe(1);
    expect(s.score).toBe(1);
    s.items.push({ x: 150, y: 360, vy: 100, kind: 'oil', icon: 0 });
    expect(stepGame(s, 0.016).splats).toBe(1);
    expect(s.score).toBe(0);
    s.items.push({ x: 150, y: 360, vy: 100, kind: 'oil', icon: 0 });
    stepGame(s, 0.016);
    expect(s.score).toBe(0);
  });
  it('items that are missed fall off and are removed', () => {
    const s = createState(300, 400);
    s.spawnIn = 99;
    setTortuX(s, 50);
    s.items.push({ x: 250, y: 395, vy: 600, kind: 'food', icon: 0 });
    stepGame(s, 0.1);
    expect(s.items.length).toBe(0);
    expect(s.score).toBe(0);
  });
  it('round ends after 15 seconds', () => {
    const s = createState(300, 400);
    let ended = false;
    for (let i = 0; i < 1000 && !ended; i++) ended = stepGame(s, 0.05).ended;
    expect(ended).toBe(true);
    expect(s.timeLeft).toBe(0);
    expect(ROUND_SECONDS).toBe(15);
  });
});
