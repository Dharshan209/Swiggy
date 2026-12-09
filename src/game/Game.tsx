import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, vibrate } from '../audio';
import { openWhatsApp, scoreShareText, surveyUrl } from '../lib/share';
import { loadGameImages, type GameImages } from './assets';
import { ITEM_R, ROUND_SECONDS, TORTU_H, TORTU_W, createState, setTortuX, stepGame, type GameState } from './engine';

const BEST_KEY = 'tortu_best_score';
const FRAME_MS = 1000 / 60;

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

type Phase = 'idle' | 'playing' | 'over';

/** Fun-only mini-game. Never touches Supabase or any network. */
export function Game({ onExit }: { onExit: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<GameImages | null>(null);
  const state = useRef<GameState | null>(null);
  const phase = useRef<Phase>('idle');
  const raf = useRef(0);
  const last = useRef(0);

  const [phaseUi, setPhaseUi] = useState<Phase>('idle');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [best, setBest] = useState(readBest());

  const draw = useCallback(() => {
    const cv = canvas.current;
    const s = state.current;
    const img = images.current;
    if (!cv || !s) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s.w, s.h);
    const sx = s.shake > 0 ? (Math.random() - 0.5) * 8 : 0;
    ctx.save();
    ctx.translate(sx, 0);
    if (img) {
      for (const it of s.items) {
        const pic = it.kind === 'oil' ? img.oil : img.foods[it.icon];
        ctx.drawImage(pic, it.x - ITEM_R, it.y - ITEM_R, ITEM_R * 2, ITEM_R * 2);
      }
      ctx.drawImage(img.tortu, s.tortuX - TORTU_W / 2, s.h - TORTU_H, TORTU_W, TORTU_H);
    }
    ctx.restore();
  }, []);

  const resize = useCallback(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const dpr = window.devicePixelRatio || 1; // crisp on high-DPI screens
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    if (state.current) {
      state.current.w = w;
      state.current.h = h;
      setTortuX(state.current, state.current.tortuX);
    } else {
      state.current = createState(w, h);
    }
    draw();
  }, [draw]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  }, []);

  const finish = useCallback(() => {
    phase.current = 'over';
    stop();
    sfx.gameEnd();
    const final = state.current?.score ?? 0;
    setScore(final);
    setTimeLeft(0);
    setBest((b) => {
      const nb = Math.max(b, final);
      try { localStorage.setItem(BEST_KEY, String(nb)); } catch { /* ignore */ }
      return nb;
    });
    setPhaseUi('over');
  }, [stop]);

  const loop = useCallback(
    (t: number) => {
      raf.current = requestAnimationFrame(loop);
      const delta = t - last.current;
      if (delta < FRAME_MS - 1) return; // cap at ~60 fps (skips extra frames on 120Hz screens)
      last.current = t;
      const s = state.current;
      if (!s || phase.current !== 'playing') return;
      const ev = stepGame(s, Math.min(delta, 50) / 1000);
      if (ev.caught) { sfx.catch(); vibrate(15); }
      if (ev.splats) sfx.splat();
      setScore(s.score);
      setTimeLeft(Math.ceil(s.timeLeft));
      draw();
      if (ev.ended) finish();
    },
    [draw, finish],
  );

  const begin = useCallback(() => {
    const el = wrap.current;
    if (!el) return;
    state.current = createState(el.clientWidth, el.clientHeight);
    phase.current = 'playing';
    setPhaseUi('playing');
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    sfx.tap();
    stop();
    last.current = performance.now();
    raf.current = requestAnimationFrame(loop);
  }, [loop, stop]);

  // Setup: sizing, image loading, pause when the tab is hidden.
  useEffect(() => {
    resize();
    void loadGameImages().then((i) => { images.current = i; draw(); });
    const ro = new ResizeObserver(resize);
    if (wrap.current) ro.observe(wrap.current);
    const onVis = () => {
      if (document.hidden) stop();
      else if (phase.current === 'playing' && !raf.current) {
        last.current = performance.now(); // don't count hidden time
        raf.current = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      stop();
    };
  }, [resize, draw, loop, stop]);

  function onPointer(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!state.current || phase.current !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTortuX(state.current, e.clientX - rect.left);
    if (!raf.current) draw();
  }

  return (
    <div className="flex flex-1 flex-col px-4 pb-6">
      <div className="flex items-center justify-between py-2 text-lg font-extrabold text-ink" aria-live="off">
        <span>Score: {score}</span>
        <span>⏱ {timeLeft}s</span>
      </div>

      <div ref={wrap} className="relative min-h-[320px] flex-1 overflow-hidden rounded-2xl border-2 border-mint bg-mintlight">
        <canvas
          ref={canvas}
          className="absolute inset-0 h-full w-full"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          aria-label="Snack Catch game area: drag left and right to move Tortu"
        />
        {phaseUi === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/80 px-6 text-center">
            <h2 className="text-2xl font-extrabold text-ink">Tortu's Snack Catch</h2>
            <p className="text-base text-ink">Drag to catch food. Dodge the oil drops! 15 seconds.</p>
            <button type="button" onClick={begin} className="h-14 w-48 rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]">
              Go!
            </button>
          </div>
        )}
        {phaseUi === 'over' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/90 px-6 text-center">
            <h2 className="text-2xl font-extrabold text-ink">Time's up!</h2>
            <p className="text-4xl font-extrabold text-forest">{score}</p>
            <p className="text-base text-ink">Best: {best}</p>
            <div className="mt-3 flex w-full max-w-xs flex-col gap-2.5">
              <button type="button" onClick={begin} className="h-14 rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]">
                Play again
              </button>
              <button
                type="button"
                onClick={() => openWhatsApp(scoreShareText(score, surveyUrl()))}
                className="h-14 rounded-2xl border-2 border-forest bg-white text-lg font-extrabold text-forest active:scale-[0.98]"
              >
                Share score
              </button>
            </div>
          </div>
        )}
      </div>

      <button type="button" onClick={onExit} className="mt-4 h-14 rounded-2xl border-2 border-gray-300 bg-white text-base font-extrabold text-ink active:scale-[0.98]">
        Back
      </button>
    </div>
  );
}
