import { useEffect } from 'react';
import { sfx } from '../audio';
import { Confetti } from '../components/Confetti';
import { Credit } from '../components/Credit';
import { Mascot } from '../components/Mascot';

export function Thanks() {
  useEffect(() => {
    sfx.celebrate();
  }, []);
  return (
    <div className="flex flex-1 flex-col items-center px-4 pb-8 pt-4 text-center">
      <Confetti />
      <Mascot name="cake" size={180} bob />
      <h2 className="mt-3 text-2xl font-extrabold text-ink">Tortu's plate is full! 🎉</h2>
      <p className="mt-1 text-base text-forest">Thank you for your answers.</p>
      <Credit />
    </div>
  );
}
