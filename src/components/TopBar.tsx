import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { isMuted, toggleMute } from '../audio';
import type { Sticker as StickerName } from '../data/questions';
import { Sticker } from './Sticker';

// Fixed per-step stickers: independent of any answer (keeps feedback neutral).
const PLATE: StickerName[] = ['pizza', 'popcorn', 'burger', 'lollipop'];
// Where each sticker sits on the 56px plate (top-left, top-right, bottom-left, bottom-right).
const SPOTS = [
  { left: 3, top: 3 },
  { right: 3, top: 3 },
  { left: 3, bottom: 3 },
  { right: 3, bottom: 3 },
];

export function TopBar({ filled, showPlate = true }: { filled: number; showPlate?: boolean }) {
  const [muted, setMuted] = useState(isMuted());
  return (
    <header className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2">
      {/* The plate is hidden on the Welcome screen, where an empty progress bar looks broken. */}
      {!showPlate ? (
        <span />
      ) : (
        <div
          className="flex items-center gap-2"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={filled}
          aria-label={`Plate: ${filled} of 4 filled`}
        >
          {/* A real plate: white dish, mint rim, stickers land in four spots as questions are answered. */}
          <div className="relative h-14 w-14 rounded-full border-2 border-mint bg-white shadow-sm">
            <div className="absolute inset-[5px] rounded-full border border-dashed border-mint/60" />
            {PLATE.map((s, i) => {
              const pos = SPOTS[i];
              return (
                <span key={s} className="absolute flex h-6 w-6 items-center justify-center" style={pos}>
                  <AnimatePresence>
                    {i < filled ? (
                      <motion.span
                        key="on"
                        initial={{ scale: 0, rotate: -30 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      >
                        <Sticker name={s} size={24} />
                      </motion.span>
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />
                    )}
                  </AnimatePresence>
                </span>
              );
            })}
          </div>
          <span className="text-sm font-extrabold tabular-nums text-forest">{filled}/4</span>
        </div>
      )}
      <button
        type="button"
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        aria-pressed={muted}
        onClick={() => setMuted(toggleMute())}
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-mint bg-white text-forest active:scale-95"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
          {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />}
        </svg>
      </button>
    </header>
  );
}
