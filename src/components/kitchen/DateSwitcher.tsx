"use client";
import { useRouter } from "next/navigation";
import { addDays, cn, dayLabel } from "@/lib/format";

/** Today / Tomorrow / pick-a-date control. Writes ?date= to the URL. */
export function DateSwitcher({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const go = (d: string) => router.push(d === today ? "/kitchen" : `/kitchen?date=${d}`);
  const tomorrow = addDays(today, 1);
  const pill = (active: boolean) =>
    cn("h-10 rounded-full px-4 text-sm font-semibold border transition", active ? "bg-brand text-white border-brand" : "bg-white text-ink-2 border-line hover:bg-canvas");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={pill(date === today)} onClick={() => go(today)}>Today</button>
      <button type="button" className={pill(date === tomorrow)} onClick={() => go(tomorrow)}>Tomorrow</button>
      <label className="flex items-center gap-2 text-sm text-muted">
        <span className="sr-only">Pick a date</span>
        <input type="date" value={date} onChange={(e) => e.target.value && go(e.target.value)}
          className="h-10 rounded-full border border-line bg-white px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand" />
      </label>
      <span className="text-sm font-medium text-ink-2">{dayLabel(date, { weekday: "long", day: "numeric", month: "long" })}</span>
    </div>
  );
}
