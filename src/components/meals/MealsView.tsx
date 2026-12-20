"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Undo2, UtensilsCrossed } from "lucide-react";
import { Button, Card, DietBadge, LinkButton, Notice, PageHeader, VegMark } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { cn, dateTimeIST, dayLabel, rupees, SLOT_INFO, timeLeft } from "@/lib/format";
import type { CustomOrderItem, DailyMenu, MealSlot, Subscription } from "@/lib/types";

export function MealsView({ sub, slots: initial, menu, customItems, today }: {
  sub: Subscription | null; slots: MealSlot[]; menu: DailyMenu[]; customItems: CustomOrderItem[]; today: string;
}) {
  const router = useRouter();
  const [slots, setSlots] = useState(initial);
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<MealSlot | null>(null);
  const dates = useMemo(() => Array.from(new Set(slots.map((s) => s.slot_date))), [slots]);
  const [selected, setSelected] = useState(() => (dates.includes(today) ? today : dates[0] ?? today));

  const [seen, setSeen] = useState(initial);
  if (seen !== initial) { setSeen(initial); setSlots(initial); }
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const cancelled = slots.filter((s) => s.status === "cancelled").length;
  const left = slots.filter((s) => s.status !== "cancelled" && new Date(s.delivery_at) > now).length;
  const perMeal = sub?.per_meal_paise ?? 0;
  const daySlots = slots.filter((s) => s.slot_date === selected);

  async function setCancel(m: MealSlot, cancel: boolean) {
    setError(null); setBusy(m.id); setConfirm(null);
    const prev = slots;
    setSlots((all) => all.map((s) => (s.id === m.id ? { ...s, status: cancel ? "cancelled" : "scheduled" } : s)));
    const { error: e } = await createClient().rpc("fm_set_meal_cancelled", { p_slot: m.id, p_cancel: cancel });
    setBusy(null);
    if (e) { setSlots(prev); setError(e.message); return; }
    router.refresh();
  }

  return (
    <div>
      <PageHeader title="My meals" subtitle={sub ? `${dayLabel(sub.start_date)} → ${dayLabel(sub.end_date)}` : "Your custom meals"} action={sub && <DietBadge diet={sub.diet} />} />
      {error && <Notice tone="error" className="mb-3">{error}</Notice>}

      {sub && (
        <>
          <Card className="mb-4 grid grid-cols-3 divide-x divide-line p-4 text-center">
            <div><p className="text-2xl font-extrabold">{left}</p><p className="text-xs text-muted">meals left</p></div>
            <div><p className="text-2xl font-extrabold">{cancelled}</p><p className="text-xs text-muted">skipped</p></div>
            <div><p className="text-2xl font-extrabold text-veg">{rupees(cancelled * perMeal)}</p><p className="text-xs text-muted">credit earned</p></div>
          </Card>
          {sub.status === "completed" && <Notice tone="info" className="mb-3">This plan has ended. <a href="/plans/subscription" className="font-semibold underline">Renew for next month</a></Notice>}

          <div role="listbox" aria-label="Pick a day" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-10 md:overflow-visible md:px-0">
            {dates.map((d) => {
              const skipped = slots.filter((s) => s.slot_date === d && s.status === "cancelled").length;
              return (
                <button key={d} role="option" aria-selected={d === selected} onClick={() => setSelected(d)}
                  className={cn("relative flex min-h-[64px] min-w-[64px] shrink-0 flex-col items-center justify-center rounded-xl border-2 text-sm font-semibold",
                    d === selected ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-ink-2")}>
                  <span className="text-xs font-medium">{dayLabel(d, { weekday: "short" })}</span>
                  <span>{dayLabel(d, { day: "numeric", month: "short" })}</span>
                  {d === today && <span className="text-[10px] uppercase text-brand">Today</span>}
                  {skipped > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-danger" aria-label={`${skipped} skipped`} />}
                </button>
              );
            })}
          </div>

          <h2 className="mb-2 mt-4 font-bold">{dayLabel(selected, { weekday: "long", day: "numeric", month: "long" })}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {(["lunch", "dinner"] as const).map((slot) => {
              const m = daySlots.find((s) => s.slot === slot);
              if (!m) return null;
              const dish = menu.find((x) => x.menu_date === selected && x.slot === slot);
              const info = SLOT_INFO[slot];
              const left = timeLeft(m.cancel_deadline, now);
              const isCancelled = m.status === "cancelled";
              const delivered = m.status === "delivered" || (!isCancelled && new Date(m.delivery_at) < now);
              return (
                <Card key={m.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{info.label}</h3>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", isCancelled ? "bg-nonveg-soft text-danger" : delivered ? "bg-canvas text-muted" : "bg-veg-soft text-veg")}>
                      {isCancelled ? "Skipped" : delivered ? "Delivered" : "Scheduled"}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-2 text-[15px]"><VegMark veg={sub.diet === "veg"} />{dish?.dish_name ?? "Chef's special thali"}</p>
                  {dish?.restaurant_name && <p className="text-xs text-muted">from {dish.restaurant_name}</p>}
                  <p className="mt-1 flex items-center gap-1 text-sm text-ink-2"><Clock className="size-4" aria-hidden /> Delivery {info.time}</p>
                  {!delivered && (
                    <p className="mt-1 text-sm text-muted">{left ? `Change until ${info.cutoff} · ${left} left` : `Locked — changes closed at ${info.cutoff}`}</p>
                  )}
                  <div className="mt-3">
                    {isCancelled ? (
                      <Button variant="secondary" full loading={busy === m.id} disabled={!left} onClick={() => setCancel(m, false)}><Undo2 className="size-4" /> Undo skip</Button>
                    ) : (
                      <Button variant="danger" full loading={busy === m.id} disabled={!left || delivered} onClick={() => setConfirm(m)}>Skip this meal</Button>
                    )}
                    {!left && !delivered && <p className="mt-1 text-xs text-muted">Too late: meals can only be changed up to 2 hours before delivery.</p>}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <section className="mt-8">
        <h2 className="mb-2 font-bold">Custom meals · next 7 days</h2>
        {customItems.length === 0 ? (
          <Card className="flex items-center justify-between gap-3 p-4">
            <p className="text-sm text-ink-2">No custom meals planned.</p>
            <LinkButton href="/plans/custom" variant="secondary" size="sm">Build one</LinkButton>
          </Card>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {customItems.map((i) => (
              <Card key={i.id} className="flex items-center gap-3 p-3">
                <UtensilsCrossed className="size-5 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate font-semibold"><VegMark veg={i.is_veg} />{i.item_name}{i.qty > 1 && ` ×${i.qty}`}</p>
                  <p className="truncate text-xs text-muted">{i.restaurant_name} · {dayLabel(i.item_date)} {SLOT_INFO[i.slot].label} · {dateTimeIST(i.delivery_at).split(", ")[1]}</p>
                </div>
                <span className="text-sm font-semibold">{rupees(i.price_paise * i.qty)}</span>
              </Card>
            ))}
          </div>
        )}
      </section>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setConfirm(null)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-labelledby="skip-title" className="relative w-full rounded-t-3xl bg-white p-5 shadow-pop md:max-w-sm md:rounded-3xl"
            onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}>
            <h2 id="skip-title" className="text-lg font-bold">Skip {SLOT_INFO[confirm.slot].label.toLowerCase()} on {dayLabel(confirm.slot_date)}?</h2>
            <p className="mt-2 text-ink-2">You&apos;ll get {rupees(perMeal)} credit next month. You can undo until {SLOT_INFO[confirm.slot].cutoff}.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" autoFocus onClick={() => setConfirm(null)}>Keep meal</Button>
              <Button onClick={() => setCancel(confirm, true)}>Yes, skip</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
