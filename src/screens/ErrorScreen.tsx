import { Mascot } from '../components/Mascot';

export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Mascot name="donut" size={180} />
      <h2 className="mt-4 text-2xl font-extrabold text-ink">Oops, the plate slipped!</h2>
      <p className="mt-2 text-base text-gray-700">Check your connection and try again. Your answers are safe.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 h-14 w-full max-w-xs rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]"
      >
        Try again
      </button>
    </div>
  );
}
