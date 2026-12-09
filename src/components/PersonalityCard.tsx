import { forwardRef, useEffect, useRef, useState } from 'react';
import type { Personality } from '../data/questions';

export const CARD_W = 1080;
export const CARD_H = 1350;

interface Props {
  personality: Personality;
  url: string;
}

/**
 * Rendered at the 1080x1350 export size and scaled down with a CSS transform to fit its parent
 * (both width and height), so the screen around it never needs to scroll.
 * `ref` points at the full-size node so html-to-image exports at native resolution.
 */
export const PersonalityCard = forwardRef<HTMLDivElement, Props>(function PersonalityCard({ personality, url }, ref) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => {
      setScale(Math.min(el.clientWidth / CARD_W, el.clientHeight / CARD_H));
      setBox({ w: el.clientWidth, h: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className="relative h-full w-full overflow-hidden">
      <div
        ref={ref}
        style={{
          position: 'absolute',
          // Centred in whatever space the screen leaves for it.
          top: Math.max(0, (box.h - CARD_H * scale) / 2),
          left: Math.max(0, (box.w - CARD_W * scale) / 2),
          width: CARD_W,
          height: CARD_H,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: '#FFFBF2',
          border: '24px solid #7BC47F',
          boxSizing: 'border-box',
          borderRadius: 64,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '80px 70px 70px',
          fontFamily: 'Nunito, system-ui, sans-serif',
          color: '#1F2A24',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 800, color: '#2F6B3A', letterSpacing: 2 }}>MY FOOD PERSONALITY</div>
        <img
          src={`/mascot/${personality.sticker}.webp`}
          alt=""
          width={560}
          height={560}
          style={{ width: 560, height: 560, objectFit: 'contain' }}
        />
        <div>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05 }}>{personality.title}</div>
          <div style={{ fontSize: 44, marginTop: 28, color: '#2F6B3A', fontWeight: 700 }}>{personality.line}</div>
        </div>
        <div>
          <div style={{ fontSize: 48, fontWeight: 800 }}>I helped Tortu fill its plate 🐢</div>
          <div style={{ fontSize: 34, marginTop: 14, color: '#2F6B3A' }}>{url.replace(/^https?:\/\//, '')}</div>
        </div>
      </div>
    </div>
  );
});
