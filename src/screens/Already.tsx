import { Mascot } from '../components/Mascot';
import { inviteShareText, openWhatsApp, shareText, surveyUrl } from '../lib/share';

export function Already({ onPlay }: { onPlay: () => void }) {
  const url = surveyUrl();
  const text = inviteShareText(url);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Mascot name="teacup" size={200} />
      <h2 className="mt-4 text-2xl font-extrabold text-ink">You've already filled Tortu's plate — thank you!</h2>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={() => openWhatsApp(text)}
          className="h-14 rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]"
        >
          Share on WhatsApp
        </button>
        <button
          type="button"
          onClick={() => void shareText(text, url)}
          className="h-14 rounded-2xl border-2 border-forest bg-white text-lg font-extrabold text-forest active:scale-[0.98]"
        >
          Share link
        </button>
        <button
          type="button"
          onClick={onPlay}
          className="h-14 rounded-2xl border-2 border-gray-300 bg-white text-lg font-extrabold text-ink active:scale-[0.98]"
        >
          Play Snack Catch
        </button>
      </div>
    </div>
  );
}
