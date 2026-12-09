// Pure game logic for Tortu's Snack Catch (no DOM), so it can be unit-tested.

export const ROUND_SECONDS = 15;
export const TORTU_W = 96;
export const TORTU_H = 96;
export const ITEM_R = 20;
export const FOOD_ICONS = 5; // dumpling, roti, idli, samosa, apple

export interface Item {
  x: number;
  y: number;
  vy: number;
  kind: 'food' | 'oil';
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
}

export interface StepEvents {
  caught: number;
  splats: number;
  ended: boolean;
}

export function createState(w: number, h: number): GameState {
  return { w, h, items: [], score: 0, timeLeft: ROUND_SECONDS, elapsed: 0, spawnIn: 0.4, tortuX: w / 2, shake: 0 };
}

export function setTortuX(s: GameState, x: number) {
  const half = TORTU_W / 2;
  s.tortuX = Math.max(half, Math.min(s.w - half, x));
}

export function stepGame(s: GameState, dt: number, rand: () => number = Math.random): StepEvents {
  const ev: StepEvents = { caught: 0, splats: 0, ended: false };
  if (s.timeLeft <= 0) return { ...ev, ended: true };

  s.elapsed += dt;
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  s.shake = Math.max(0, s.shake - dt);

  // Spawn: gets faster over the round.
  s.spawnIn -= dt;
  if (s.spawnIn <= 0) {
    const oil = rand() < 0.25;
    s.items.push({
      x: ITEM_R + rand() * (s.w - ITEM_R * 2),
      y: -ITEM_R,
      vy: 150 + s.elapsed * 18 + rand() * 40,
      kind: oil ? 'oil' : 'food',
      icon: Math.floor(rand() * FOOD_ICONS),
    });
    s.spawnIn = Math.max(0.28, 0.7 - s.elapsed * 0.025);
  }

  const top = s.h - TORTU_H + 14;
  const next: Item[] = [];
  for (const it of s.items) {
    it.y += it.vy * dt;
    const hit = it.y + ITEM_R >= top && it.y - ITEM_R <= s.h && Math.abs(it.x - s.tortuX) <= TORTU_W / 2;
    if (hit) {
      if (it.kind === 'food') {
        s.score += 1;
        ev.caught++;
      } else {
        s.score = Math.max(0, s.score - 1);
        s.shake = 0.25;
        ev.splats++;
      }
    } else if (it.y - ITEM_R <= s.h) {
      next.push(it);
    }
  }
  s.items = next;

  if (s.timeLeft <= 0) ev.ended = true;
  return ev;
}
