import { toBlob } from 'html-to-image';
import { useEffect, useMemo, useRef } from 'react';
import { sfx } from '../audio';
import { Confetti } from '../components/Confetti';
import { Mascot } from '../components/Mascot';
import { PersonalityCard } from '../components/PersonalityCard';
import { pickPersonality } from '../data/questions';
import { openWhatsApp, personalityShareText, shareImage, surveyUrl } from '../lib/share';

export function Thanks({ q1, onPlay }: { q1: string[]; onPlay: () => void }) {
  const personality = useMemo(() => pickPersonality(q1), [q1]);
  const url = surveyUrl();
  const cardRef = useRef<HTMLDivElement>(null);
  const cached = useRef<Blob | null>(null);
  const text = personalityShareText(personality.title, url);

  useEffect(() => {
    sfx.celebrate();
  }, []);

  async function render(): Promise<Blob | null> {
    if (cached.current) return cached.current;
    if (!cardRef.current) return null;
    // Export at native 1080x1350 regardless of the on-screen scale.
    const blob = await toBlob(cardRef.current, {
      width: 1080,
      height: 1350,
      pixelRatio: 1,
      cacheBust: true,
      style: { transform: 'none', left: '0', top: '0' },
    });
    cached.current = blob;
    return blob;
  }

  // Pre-render shortly after mount so the share tap can run inside the user gesture.
  useEffect(() => {
    const t = window.setTimeout(() => void render().catch(() => undefined), 800);
    return () => window.clearTimeout(t);
  }, []);

  async function shareCard() {
    const blob = await render().catch(() => null);
    if (blob) await shareImage(blob, text);
    else openWhatsApp(text);
  }

  // Fits one phone screen: the card shrinks to the space left over, so nothing scrolls.
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center px-4 pb-3 text-center">
      <Confetti />
      <div className="mt-3 flex items-center gap-2">
        <Mascot name="cake" size={56} bob />
        <h2 className="text-xl font-extrabold text-ink">Tortu's plate is full! 🎉</h2>
      </div>
      <div className="my-2 min-h-0 w-full flex-1">
        <PersonalityCard ref={cardRef} personality={personality} url={url} />
      </div>
      <div className="mt-3 flex w-full flex-col gap-2.5">
        <button
          type="button"
          onClick={() => openWhatsApp(text)}
          className="h-14 rounded-2xl bg-mint text-lg font-extrabold text-ink shadow-md active:scale-[0.98]"
        >
          Share on WhatsApp
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void shareCard()}
            className="h-[52px] rounded-2xl border-2 border-forest bg-white text-base font-extrabold text-forest active:scale-[0.98]"
          >
            Share card
          </button>
          <button
            type="button"
            onClick={onPlay}
            className="h-[52px] rounded-2xl border-2 border-gray-300 bg-white text-base font-extrabold text-ink active:scale-[0.98]"
          >
            Play Snack Catch
          </button>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-gray-500">Illustrations: Vecteezy</p>
    </div>
  );
}
