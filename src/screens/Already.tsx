import { Mascot } from '../components/Mascot';

export function Already() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Mascot name="teacup" size={200} />
      <h2 className="mt-4 text-2xl font-extrabold text-ink">You've already filled Tortu's plate — thank you!</h2>
    </div>
  );
}
