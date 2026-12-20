"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { swiggyApi } from "@/lib/swiggy/client-api";
import type { DineoutRestaurant, DineoutSlot } from "@/lib/swiggy/types";
import { EmptyState, Notice, PoweredBy, Skeleton } from "@/components/ui";
import { addDays, cn, dayLabel, rupees, todayIST } from "@/lib/format";
import { ErrorNotice, SectionHead, Thumb, useLoad } from "./shared";

function SlotPicker({ restaurant }: { restaurant: DineoutRestaurant }) {
  const today = todayIST();
  const dates = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<DineoutSlot[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function pick(d: string) {
    setDate(d); setLoading(true); setError(null); setSlots(null);
    try { setSlots(await swiggyApi.dineoutSlots(restaurant.id, d)); }
    catch (e) { setError(e); }
    finally { setLoading(false); }
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      <p className="mb-2 text-sm font-semibold">Pick a date</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {dates.map((d, i) => (
          <button key={d} onClick={() => pick(d)} aria-pressed={date === d}
            className={cn("min-h-11 shrink-0 rounded-xl border px-3 text-sm font-semibold", date === d ? "border-brand bg-brand text-white" : "border-line bg-white")}>
            {i === 0 ? "Today" : dayLabel(d)}
          </button>
        ))}
      </div>
      {loading && <Skeleton className="mt-3 h-11" />}
      {error != null && <div className="mt-3"><ErrorNotice error={error} /></div>}
      {slots && (slots.length === 0 ? <p className="mt-3 text-sm text-muted">No slots on this day.</p> : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {slots.map((s) => (
            <li key={s.id} className={cn("rounded-xl border px-3 py-2 text-sm", s.available ? "border-line bg-white font-semibold" : "border-line bg-canvas text-muted line-through")}>
              {s.time}{s.available && s.offer && <span className="block text-xs font-medium text-veg">{s.offer}</span>}
              {!s.available && <span className="sr-only"> (full)</span>}
            </li>
          ))}
        </ul>
      ))}
      <p className="mt-3 text-xs text-muted">Booking happens in the Swiggy app.</p>
    </div>
  );
}

export function Dineout() {
  const { data, error, loading } = useLoad(() => swiggyApi.dineoutSearch());
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section>
      <SectionHead title="Eat out with flatmates on Dineout" subtitle="Skipped a dinner? Take your flatmates out instead." />
      <PoweredBy service="dineout" className="mb-3" />
      {loading && <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}
      {error != null && <ErrorNotice error={error} />}
      {data && data.length === 0 && <EmptyState title="No restaurants nearby" body="Check back soon." />}
      {data && data.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.slice(0, 8).map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white p-3 shadow-card">
              <button className="flex w-full items-center gap-3 text-left" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <Thumb src={r.imageUrl} className="size-20 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{r.name}</span>
                  <span className="block truncate text-sm text-muted">{[r.cuisines.slice(0, 3).join(", "), r.area].filter(Boolean).join(" · ")}</span>
                  <span className="mt-1 flex items-center gap-3 text-sm">
                    {r.rating != null && <span className="inline-flex items-center gap-1 font-semibold"><Star className="size-3.5 fill-veg text-veg" aria-hidden /> {r.rating.toFixed(1)}</span>}
                    {r.costForTwoPaise != null && <span className="text-muted">{rupees(r.costForTwoPaise)} for two</span>}
                  </span>
                  {r.offer && <span className="mt-1 block text-sm font-semibold text-veg">{r.offer}</span>}
                </span>
              </button>
              {open === r.id && <SlotPicker restaurant={r} />}
            </li>
          ))}
        </ul>
      )}
      {data && data.length > 0 && <Notice className="mt-3">Tap a restaurant to check table slots.</Notice>}
    </section>
  );
}
