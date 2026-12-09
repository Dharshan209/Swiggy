import { Mascot } from '../components/Mascot';

export function Submitting() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" role="status">
      <Mascot name="donut" size={200} bob />
      <p className="mt-4 text-xl font-extrabold text-ink">Serving your plate…</p>
    </div>
  );
}
