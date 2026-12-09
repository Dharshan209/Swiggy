// Pure game logic for Tortu's Snack Catch (no DOM), so it can be unit-tested.

export const ROUND_SECONDS = 30;
export const TORTU_W = 96;
export const TORTU_H = 96;
export const ITEM_R = 28; // 56px snacks: big enough to tell apart at speed
export const FOOD_ICONS = 5; // dumpling, roti, idli, samosa, apple
export const JUNK_ICONS = 3; // burger, fries, pizza
export const BUBBLE_SECONDS = 1.1;

// What Tortu says. Oil: a random line. Fast food: escalates the more Tortu eats in one round.
export const OIL_LINES = ['Ew, oil! 🤢', 'Too greasy!', 'Fat alert! 😵', 'Oily tummy!'];
export const JUNK_LINES = ['Ooh, fast food!', 'Another one? 🍔', 'Too much junk!'];
export const JUNK_MORE_LINES = ['Getting fat! 🐢', 'Tummy ache… 😵', 'Need veggies! 🥗', 'Junk overload!'];

export function junkLine(count: number, rand: () => number = Math.random): string {
  if (count <= JUNK_LINES.length) return JUNK_LINES[count - 1];
  return JUNK_MORE_LINES[Math.floor(rand() * JUNK_MORE_LINES.length)];
}

export interface Item {
  x: number;
  y: number;
  vy: number;
  kind: 'food' | 'junk' | 'oil';
  icon: number;
}

export interface GameState {
  w: number;
  h: number;
  items: Item[];
  score: number;
  timeLeft: number;
  elapsed: number;
  spawnIn: number;
  tortuX: number;
  shake: number;
  junkEaten: number;
  bubble: { text: string; ttl: number } | null;
}

export interface StepEvents {
  caught: number;
  splats: number;
  junk: number;
  ended: boolean;
}

export function createState(w: number, h: number): GameState {
  return { w, h, items: [], score: 0, timeLeft: ROUND_SECONDS, elapsed: 0, spawnIn: 0.4, tortuX: w / 2, shake: 0, junkEaten: 0, bubble: null };
}

export function setTortuX(s: GameState, x: number) {
  const half = TORTU_W / 2;
  s.tortuX = Math.max(half, Math.min(s.w - half, x));
}

export function stepGame(s: GameState, dt: number, rand: () => number = Math.random): StepEvents {
  const ev: StepEvents = { caught: 0, splats: 0, junk: 0, ended: false };
  if (s.timeLeft <= 0) return { ...ev, ended: true };

  s.elapsed += dt;
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  s.shake = Math.max(0, s.shake - dt);
  if (s.bubble && (s.bubble.ttl -= dt) <= 0) s.bubble = null;

  // Spawn: gets faster over the round.
  s.spawnIn -= dt;
  if (s.spawnIn <= 0) {
    const r = rand();
    const kind: Item['kind'] = r < 0.2 ? 'oil' : r < 0.45 ? 'junk' : 'food';
    s.items.push({
      x: ITEM_R + rand() * (s.w - ITEM_R * 2),
      y: -ITEM_R,
      // Speed ramps up over the round (gentler slope, since the round is 30 s).
      vy: 150 + s.elapsed * 10 + rand() * 40,
      kind,
      icon: Math.floor(rand() * (kind === 'junk' ? JUNK_ICONS : FOOD_ICONS)),
    });
    s.spawnIn = Math.max(0.3, 0.7 - s.elapsed * 0.014);
  }

  const top = s.h - TORTU_H + 14;
  const next: Item[] = [];
  for (const it of s.items) {
    it.y += it.vy * dt;
    const hit = it.y + ITEM_R >= top && it.y - ITEM_R <= s.h && Math.abs(it.x - s.tortuX) <= TORTU_W / 2;
    if (hit) {
      if (it.kind === 'oil') {
        s.score = Math.max(0, s.score - 1);
        s.shake = 0.25;
        ev.splats++;
        s.bubble = { text: OIL_LINES[Math.floor(rand() * OIL_LINES.length)], ttl: BUBBLE_SECONDS };
      } else {
        // Fast food still counts as a snack (+1); Tortu just comments on it.
        s.score += 1;
        ev.caught++;
        if (it.kind === 'junk') {
          s.junkEaten++;
          ev.junk++;
          s.bubble = { text: junkLine(s.junkEaten, rand), ttl: BUBBLE_SECONDS };
        }
      }
    } else if (it.y - ITEM_R <= s.h) {
      next.push(it);
    }
  }
  s.items = next;

  if (s.timeLeft <= 0) ev.ended = true;
  return ev;
}
