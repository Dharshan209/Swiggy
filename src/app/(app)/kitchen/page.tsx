import Link from "next/link";
import { Ban, ChefHat, Lock, Salad, Users, Wallet, PiggyBank, UtensilsCrossed } from "lucide-react";
import { Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { CancelBars } from "@/components/kitchen/CancelBars";
import { DateSwitcher } from "@/components/kitchen/DateSwitcher";
import { Kpi } from "@/components/kitchen/Kpi";
import { addDays, cn, dateTimeIST, dayLabel, rupees, SLOT_INFO, todayIST } from "@/lib/format";
import { requireKitchen } from "@/lib/supabase/server";
import type { KitchenDayRow, Slot } from "@/lib/types";

export const dynamic = "force-dynamic";

type FeedRow = { slot: Slot; slot_date: string; cancelled_at: string | null; fm_profiles: { full_name: string | null; email: string } | null };

const istInstant = (date: string, h: number, m: number) => new Date(`${date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+05:30`);

export default async function KitchenDashboard({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { supabase } = await requireKitchen();
  const sp = await searchParams;
  const today = todayIST();
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const monthStart = today.slice(0, 7) + "-01";
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  const [dayRes, cancelDayRes, subsRes, paysRes, credRes, rangeRes, feedRes, menuRes] = await Promise.all([
    supabase.rpc("fm_kitchen_day", { p_date: date }),
    supabase.from("fm_meal_slots").select("slot,fm_subscriptions(per_meal_paise)").eq("slot_date", date).eq("status", "cancelled"),
    supabase.from("fm_subscriptions").select("diet").eq("status", "active"),
    supabase.from("fm_payments").select("purpose,amount_paise").eq("status", "success").gte("created_at", `${monthStart}T00:00:00+05:30`),
    supabase.from("fm_credits").select("amount_paise").eq("status", "available"),
    supabase.from("fm_meal_slots").select("slot_date").eq("status", "cancelled").gte("slot_date", addDays(today, -14)).lte("slot_date", addDays(today, 7)).limit(5000),
    supabase.from("fm_meal_slots").select("slot,slot_date,cancelled_at,fm_profiles(full_name,email)").eq("status", "cancelled")
      .not("cancelled_at", "is", null).order("cancelled_at", { ascending: false }).limit(10),
    supabase.from("fm_daily_menu").select("menu_date,slot,diet").gte("menu_date", today).lte("menu_date", next7[6]),
  ]);
  const errors = [dayRes.error, cancelDayRes.error, subsRes.error, paysRes.error, credRes.error, rangeRes.error, feedRes.error, menuRes.error].filter(Boolean);

  const rows = (dayRes.data ?? []) as KitchenDayRow[];
  const find = (slot: Slot, diet: "veg" | "nonveg") => rows.find((r) => r.slot === slot && r.diet === diet);
  const toCook = rows.reduce((n, r) => n + r.scheduled + r.custom_items, 0);
  const cancelledN = rows.reduce((n, r) => n + r.cancelled, 0);
  const customN = rows.reduce((n, r) => n + r.custom_items, 0);
  const creditCreated = ((cancelDayRes.data ?? []) as unknown as { fm_subscriptions: { per_meal_paise: number } | null }[])
    .reduce((n, r) => n + (r.fm_subscriptions?.per_meal_paise ?? 0), 0);
  const subs = subsRes.data ?? [];
  const vegSubs = subs.filter((s) => s.diet === "veg").length;
  const pays = paysRes.data ?? [];
  const revSub = pays.filter((p) => p.purpose === "subscription").reduce((n, p) => n + p.amount_paise, 0);
  const revCustom = pays.filter((p) => p.purpose === "custom").reduce((n, p) => n + p.amount_paise, 0);
  const liability = (credRes.data ?? []).reduce((n, c) => n + c.amount_paise, 0);

  const perDay = new Map<string, number>();
  for (const r of rangeRes.data ?? []) perDay.set(r.slot_date, (perDay.get(r.slot_date) ?? 0) + 1);
  const chartDays = Array.from({ length: 22 }, (_, i) => { const d = addDays(today, i - 14); return { date: d, count: perDay.get(d) ?? 0 }; });

  const have = new Set((menuRes.data ?? []).map((m) => `${m.menu_date}|${m.slot}|${m.diet}`));
  const missing = next7.flatMap((d) => (["lunch", "dinner"] as Slot[]).flatMap((s) => (["veg", "nonveg"] as const).filter((t) => !have.has(`${d}|${s}|${t}`)).map((t) => ({ d, s, t }))));
  const missingDays = [...new Set(missing.map((m) => m.d))];

  const feed = (feedRes.data ?? []) as unknown as FeedRow[];
  const now = new Date();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader title="Kitchen dashboard" subtitle="What to cook, what was cancelled, and how the business is doing" />
      <DateSwitcher date={date} today={today} />
      {errors.length > 0 && <p role="alert" className="rounded-xl bg-nonveg-soft px-4 py-3 text-sm text-danger">Some numbers could not be loaded: {errors[0]?.message}</p>}

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Meals to cook" value={toCook} sub={`${dayLabel(date)} · both slots`} icon={<UtensilsCrossed className="size-4" />} />
        <Kpi label="Cancelled" value={cancelledN} sub={`Creates ${rupees(creditCreated)} credit`} icon={<Ban className="size-4" />} />
        <Kpi label="Active subscribers" value={subs.length} sub={`${vegSubs} veg · ${subs.length - vegSubs} non-veg`} icon={<Users className="size-4" />} />
        <Kpi label="Custom-plan meals" value={customN} sub={dayLabel(date)} icon={<Salad className="size-4" />} />
        <Kpi label="Revenue this month" value={rupees(revSub + revCustom)} sub={`Subs ${rupees(revSub)} · Custom ${rupees(revCustom)}`} icon={<Wallet className="size-4" />} />
        <Kpi label="Credit liability" value={rupees(liability)} sub="Unused, available credits" icon={<PiggyBank className="size-4" />} />
      </section>

      <Card className="overflow-x-auto">
        <div className="flex items-center justify-between p-4 pb-2"><h2 className="font-bold">Production for {dayLabel(date)}</h2></div>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="p-3 pl-4 font-semibold">Meal</th><th className="p-3 font-semibold">Diet</th>
              <th className="p-3 text-right font-semibold">To cook</th><th className="p-3 text-right font-semibold">Cancelled</th>
              <th className="p-3 text-right font-semibold">Custom</th><th className="p-3 pr-4 font-semibold">Cancel cut-off</th>
            </tr>
          </thead>
          <tbody>
            {(["lunch", "dinner"] as Slot[]).flatMap((s) => (["veg", "nonveg"] as const).map((t) => {
              const r = find(s, t);
              const info = SLOT_INFO[s];
              const locked = istInstant(date, info.hour, info.minute).getTime() - 2 * 3600_000 <= now.getTime();
              return (
                <tr key={s + t} className="border-b border-line/60 last:border-0">
                  <td className="p-3 pl-4 font-semibold">{info.label} <span className="font-normal text-muted">· {info.time}</span></td>
                  <td className="p-3"><span className={cn("font-semibold", t === "veg" ? "text-veg" : "text-nonveg")}>{t === "veg" ? "Veg" : "Non-veg"}</span></td>
                  <td className="p-3 text-right text-base font-bold tabular-nums">{(r?.scheduled ?? 0) + (r?.custom_items ?? 0)}</td>
                  <td className="p-3 text-right tabular-nums">{r?.cancelled ?? 0}</td>
                  <td className="p-3 text-right tabular-nums">{r?.custom_items ?? 0}</td>
                  <td className="p-3 pr-4">
                    <span className="mr-2">{info.cutoff}</span>
                    {locked ? <span className="inline-flex items-center gap-1 rounded-full bg-ink-2 px-2 py-0.5 text-xs font-semibold text-white"><Lock className="size-3" /> Locked · final</span>
                      : <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">Open · may change</span>}
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
        <p className="px-4 pb-3 text-xs text-muted">“To cook” = scheduled subscription meals (cancelled excluded) + custom-plan meals.</p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3"><CancelBars days={chartDays} today={today} /></div>
        <Card className="p-4 lg:col-span-2">
          <h2 className="font-bold">Latest cancellations</h2>
          {feed.length === 0 ? <p className="mt-3 text-sm text-muted">No cancellations yet.</p> : (
            <ul className="mt-2 divide-y divide-line/60">
              {feed.map((f, i) => {
                const p = f.fm_profiles;
                const who = p?.full_name?.split(" ")[0] || (p?.email ? p.email[0].toUpperCase() + "***" : "Student");
                return (
                  <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="min-w-0"><b>{who}</b> · {SLOT_INFO[f.slot].label}, {dayLabel(f.slot_date, { day: "numeric", month: "short" })}</span>
                    <span className="shrink-0 text-xs text-muted">{f.cancelled_at ? dateTimeIST(f.cancelled_at) : ""}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <ChefHat className="size-5 text-brand" aria-hidden />
          <h2 className="font-bold">Menu status · next 7 days</h2>
          <LinkButton href="/kitchen/menu" variant={missing.length ? "primary" : "secondary"} size="sm" className="ml-auto">{missing.length ? "Set missing dishes" : "Open planner"}</LinkButton>
        </div>
        {missing.length === 0 ? <p className="mt-2 text-sm text-veg">Every day, meal and diet has a dish. 🎉</p> : (
          <>
            <p className="mt-2 text-sm text-ink-2">{missing.length} of 28 cells have no dish yet.</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {missingDays.map((d) => {
                const m = missing.filter((x) => x.d === d);
                return (
                  <li key={d}><Link href="/kitchen/menu" className="block rounded-xl border border-line bg-warn-soft px-3 py-2 text-xs text-warn hover:border-brand">
                    <b>{dayLabel(d)}</b><br />{m.map((x) => `${SLOT_INFO[x.s].label[0]} ${x.t === "veg" ? "Veg" : "NV"}`).join(" · ")}
                  </Link></li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
      {rows.length === 0 && !dayRes.error && <EmptyState title="No production data for this date" />}
    </div>
  );
}
