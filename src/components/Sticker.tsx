import { useState } from 'react';
import type { Sticker as StickerName } from '../data/questions';

interface Props {
  name: StickerName;
  size?: number;
  eager?: boolean;
  className?: string;
}

/** Mascot sticker. Falls back to a coloured circle with the name if the file is missing. */
export function Sticker({ name, size = 120, eager = false, className = '' }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        role="img"
        aria-label={name}
        className={`flex items-center justify-center rounded-full bg-mint text-xs font-bold text-ink ${className}`}
        style={{ width: size, height: size }}
      >
        {name}
      </div>
    );
  }
  return (
    <img
      src={`/mascot/${name}.webp`}
      alt=""
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
