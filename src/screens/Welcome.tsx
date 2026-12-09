import { Credit } from '../components/Credit';
import { Mascot } from '../components/Mascot';

export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Mascot name="teacup" size={220} bob />
      <h1 className="mt-4 text-3xl font-extrabold text-ink">Help Tortu fill its plate 🍽️</h1>
      <p className="mt-3 text-base text-forest">4 quick taps · 30 seconds · anonymous</p>
      <button
        type="button"
        onClick={onStart}
        className="mt-8 h-14 w-full max-w-xs rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]"
      >
        Start
      </button>
      <Credit />
    </div>
  );
}
