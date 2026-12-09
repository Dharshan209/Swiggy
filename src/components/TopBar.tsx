import { useState } from 'react';
import { isMuted, toggleMute } from '../audio';
import type { Sticker as StickerName } from '../data/questions';
import { Sticker } from './Sticker';

// Fixed per-step stickers: independent of any answer (keeps feedback neutral).
const PLATE: StickerName[] = ['pizza', 'popcorn', 'burger', 'lollipop'];

export function TopBar({ filled }: { filled: number }) {
  const [muted, setMuted] = useState(isMuted());
  return (
    <header className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2">
      <div
        className="flex items-center gap-1.5 rounded-full border-2 border-mint bg-white px-2.5 py-1"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={filled}
        aria-label={`Plate: ${filled} of 4 filled`}
      >
        {PLATE.map((s, i) => (
          <span
            key={s}
            className={`flex h-8 w-8 items-center justify-center rounded-full ${i < filled ? 'bg-mintlight' : 'bg-gray-100'}`}
          >
            {i < filled ? <Sticker name={s} size={28} /> : <span className="h-2 w-2 rounded-full bg-gray-300" />}
          </span>
        ))}
      </div>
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
