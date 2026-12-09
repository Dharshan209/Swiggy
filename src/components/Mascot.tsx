import { motion, useAnimationControls } from 'framer-motion';
import { useEffect } from 'react';
import type { Sticker as StickerName } from '../data/questions';
import { Sticker } from './Sticker';

export type Reaction = 'bounce' | 'hmm' | null;

interface Props {
  name: StickerName;
  size?: number;
  /** Change `pulse` (a counter) to trigger the reaction. */
  pulse?: number;
  reaction?: Reaction;
  bob?: boolean;
}

/**
 * Mascot with a reaction animation. The reaction depends only on the question TYPE
 * (bounce for Q1/Q2/Q4, "hmm" wobble for Q3), never on which option was picked.
 */
export function Mascot({ name, size = 120, pulse = 0, reaction = 'bounce', bob = false }: Props) {
  const controls = useAnimationControls();
  useEffect(() => {
    if (!pulse) return;
    if (reaction === 'hmm') {
      controls.start({ rotate: [0, -6, 6, -3, 0], transition: { duration: 0.5 } });
    } else if (reaction === 'bounce') {
      controls.start({ scale: [1, 1.12, 0.97, 1], y: [0, -10, 0, 0], transition: { duration: 0.4 } });
    }
  }, [pulse, reaction, controls]);

  return (
    <motion.div
      animate={bob ? { y: [0, -8, 0] } : controls}
      transition={bob ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
      className="shrink-0"
      style={{ width: size, height: size }}
    >
      <Sticker name={name} size={size} eager />
    </motion.div>
  );
}
