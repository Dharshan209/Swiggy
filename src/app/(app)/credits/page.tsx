import Image from "next/image";
import { requireProfile } from "@/lib/supabase/server";
import { Card, PageHeader, Notice } from "@/components/ui";
import { DemoControls } from "@/components/credits/DemoControls";
import { dateTimeIST, dayLabel, rupees, timeLeft } from "@/lib/format";
import type { Credit, PlanPrice, Subscription } from "@/lib/types";

const STATUS = { available: "Available", applied: "Applied to a plan", expired: "Expired" } as const;

export default async function CreditsPage() {
  const { supabase, profile } = await requireProfile();
  const nowIso = new Date().toISOString();
  const [{ data: creditRows }, { data: subRows }, { data: prices }] = await Promise.all([
    supabase.from("fm_credits").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }),
    supabase.from("fm_subscriptions").select("*").eq("user_id", profile.id).order("start_date", { ascending: false }),
    supabase.from("fm_plan_prices").select("*"),
  ]);
  const credits = (creditRows ?? []) as Credit[];
  const subs = (subRows ?? []) as Subscription[];
  const subById = new Map(subs.map((s) => [s.id, s]));
  const active = subs.find((s) => s.status === "active") ?? null;
  const live = credits.filter((c) => c.status === "available" && c.expires_at > nowIso);
  const balance = live.reduce((s, c) => s + c.amount_paise, 0);
  const soonest = live.map((c) => c.expires_at).sort()[0];
  const diet = active?.diet ?? profile.diet_pref ?? "veg";
  const nextPrice = ((prices ?? []) as PlanPrice[]).find((p) => p.diet === diet)?.monthly_paise ?? (diet === "veg" ? 750000 : 850000);

  return (
    <div className="space-y-4">
      <PageHeader title="Credits" subtitle="Skipped meals come back to you as credit" />
      <Card className="p-5">
        <p className="text-sm text-muted">Available balance</p>
        <p className="text-4xl font-extrabold tracking-tight text-veg">{rupees(balance)}</p>
        {balance > 0 ? (
          <p className="mt-2 text-[15px] text-ink-2">Your next month will cost <b>{rupees(Math.max(nextPrice - balance, 0))}</b> instead of {rupees(nextPrice)}.
            {soonest && <> Use it by <b>{dateTimeIST(soonest)}</b> ({timeLeft(soonest) ?? "expired"} left).</>}</p>
        ) : <p className="mt-2 text-[15px] text-ink-2">No credit right now. Skip a meal and it will show up here after your month ends.</p>}
      </Card>

      <section>
        <h2 className="mb-2 font-bold">History</h2>
        {credits.length === 0 ? (
          <Card className="flex flex-col items-center p-6 text-center">
            <Image src="/mascot/teacup.webp" alt="" width={96} height={96} className="size-24 object-contain" />
            <p className="mt-2 text-sm text-muted">Nothing here yet.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {credits.map((c) => {
              const src = subById.get(c.source_subscription_id);
              const expired = c.status === "available" && c.expires_at <= nowIso;
              return (
                <Card key={c.id} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{rupees(c.amount_paise)} <span className="font-normal text-muted">· {c.meals_cancelled} meals skipped</span></p>
                    <p className="text-sm text-muted">From {src ? `${dayLabel(src.start_date, { day: "numeric", month: "short" })} – ${dayLabel(src.end_date, { day: "numeric", month: "short" })}` : "a past month"} · expires {dateTimeIST(c.expires_at)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-canvas px-2.5 py-1 text-xs font-semibold">{expired ? "Expired" : STATUS[c.status]}</span>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Card className="p-4">
        <h2 className="font-bold">How credits work</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-ink-2">
          <li>Each skipped meal is worth its per-meal price (₹125 veg, ₹141.67 non-veg).</li>
          <li>When your month ends, the total becomes credit.</li>
          <li>It is taken off your next subscription automatically.</li>
          <li>Credit expires 15 days after the month ends.</li>
        </ul>
      </Card>

      <DemoControls subId={active?.id ?? null} />
      {!active && <Notice tone="info">Demo controls need an active subscription.</Notice>}
    </div>
  );
}
