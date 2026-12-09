import { Credit } from '../components/Credit';
import { Mascot } from '../components/Mascot';

export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center px-6 pb-6 text-center">
      <div className="flex flex-1 flex-col items-center justify-center">
        <Mascot name="teacup" size={220} bob />
        <h1 className="mt-4 text-3xl font-extrabold leading-tight text-ink">
          Help Tortu fill its <span className="whitespace-nowrap">plate 🍽️</span>
        </h1>
        <p className="mt-3 text-base text-forest">4 quick taps · 30 seconds · anonymous</p>
      </div>
      {/* Primary action sits in the thumb zone at the bottom, like a native app. */}
      <button
        type="button"
        onClick={onStart}
        className="h-14 w-full rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]"
      >
        Start
      </button>
      <Credit />
    </div>
  );
}
