import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

const COLORS = ['#7BC47F', '#2F6B3A', '#F5D547', '#9AD8F0', '#F4A6C0'];

/** Light confetti burst: 24 pieces, pure CSS/transform animation. */
export function Confetti() {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 360,
        delay: Math.random() * 0.4,
        rot: Math.random() * 540,
        color: COLORS[i % COLORS.length],
      })),
    [],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-0 overflow-visible" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute left-1/2 top-24 block h-2.5 w-1.5 rounded-sm"
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: 420 + Math.random() * 120, opacity: [1, 1, 0], rotate: p.rot }}
          transition={{ duration: 1.8, delay: p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
