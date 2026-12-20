"use client";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PageHeader, Card, Notice, Button, LinkButton, DietBadge } from "@/components/ui";
import { PaymentSheet } from "@/components/payment/PaymentSheet";
import { createClient } from "@/lib/supabase/client";
import { addDays, cn, dayLabel, rupees, SLOT_INFO } from "@/lib/format";
import type { Credit, DailyMenu, Diet, PlanPrice, Subscription } from "@/lib/types";

const FALLBACK = { veg: 750000, nonveg: 850000 };

export function SubscribeFlow({ prices, credits, menu, active, initialDiet, today }: {
  prices: PlanPrice[]; credits: Credit[]; menu: DailyMenu[]; active: Subscription | null; initialDiet: Diet; today: string;
}) {
  const router = useRouter();
  const [diet, setDiet] = useState<Diet>(initialDiet);
  const [start, setStart] = useState(addDays(today, 1));
  const [open, setOpen] = useState(false);
  const [doneStart, setDoneStart] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const price = prices.find((p) => p.diet === diet)?.monthly_paise ?? FALLBACK[diet];
  const creditTotal = Math.min(credits.reduce((s, c) => s + c.amount_paise, 0), price);
  const toPay = price - creditTotal;
  const startDates = Array.from({ length: 14 }, (_, i) => addDays(today, i + 1));
  const previewDays = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const dish = (d: string, slot: "lunch" | "dinner") => menu.find((m) => m.menu_date === d && m.slot === slot && m.diet === diet);
  const hasMenu = previewDays.some((d) => dish(d, "lunch") || dish(d, "dinner"));

  async function pay(method: "upi" | "card") {
    const { error } = await createClient().rpc("fm_create_subscription", { p_diet: diet, p_start: start, p_method: method });
    if (error) {
      const m = error.message;
      if (error.code === "23505" || /fm_one_active_sub|duplicate key/i.test(m)) throw new Error("You already have an active subscription. Open My meals to manage it.");
      throw new Error(m);
    }
    setCreated(start);
  }

  function closeSheet() {
    setOpen(false);
    if (created) { setDoneStart(created); router.refresh(); }
  }

  if (doneStart) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-8 text-center">
        <Image src="/mascot/cake.webp" alt="" width={160} height={160} className="size-40 object-contain" />
        <h1 className="mt-4 text-2xl font-extrabold">You&apos;re all set!</h1>
        <p className="mt-2 text-ink-2">Your first lunch arrives on <b>{dayLabel(doneStart, { weekday: "long", day: "numeric", month: "long" })}</b> at {SLOT_INFO.lunch.time}.</p>
        <LinkButton href="/meals" size="lg" className="mt-6" full>Go to My meals</LinkButton>
        <LinkButton href="/home" variant="ghost" className="mt-2">Back to home</LinkButton>
      </div>
    );
  }

  if (active && !created) {
    return (
      <div>
        <PageHeader title="Monthly subscription" back="/plans" />
        <Notice tone="info">You already have an active subscription until {dayLabel(active.end_date)}. You can renew once it ends.</Notice>
        <LinkButton href="/meals" className="mt-4">Go to My meals</LinkButton>
      </div>
    );
  }

  return (
    <div className="pb-24 md:pb-0">
      <PageHeader title="Monthly subscription" subtitle="Lunch + dinner, every day for 30 days" back="/plans" />
      <div className="grid gap-4 md:grid-cols-[1fr_340px] md:items-start">
        <div className="space-y-4">
          <Card className="p-4">
            <h2 className="font-bold">1. Choose your diet</h2>
            <div role="radiogroup" aria-label="Diet" className="mt-3 grid grid-cols-2 gap-2">
              {(["veg", "nonveg"] as const).map((d) => (
                <button key={d} type="button" role="radio" aria-checked={diet === d} onClick={() => setDiet(d)}
                  className={cn("min-h-[64px] rounded-xl border-2 px-3 py-2 text-left", diet === d ? "border-brand bg-brand-soft" : "border-line")}>
                  <DietBadge diet={d} />
                  <span className="mt-1 block text-sm font-semibold">{rupees(prices.find((p) => p.diet === d)?.monthly_paise ?? FALLBACK[d])} / month</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="font-bold">2. Pick a start date</h2>
            <p className="text-sm text-muted">Starts from tomorrow so the kitchen can plan your first meal.</p>
            <div role="radiogroup" aria-label="Start date" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
              {startDates.map((d) => (
                <button key={d} type="button" role="radio" aria-checked={start === d} onClick={() => setStart(d)}
                  className={cn("flex min-h-[56px] min-w-[72px] shrink-0 flex-col items-center justify-center rounded-xl border-2 px-2 text-sm font-semibold", start === d ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2")}>
                  <span className="text-xs font-medium">{dayLabel(d, { weekday: "short" })}</span>
                  <span>{dayLabel(d, { day: "numeric", month: "short" })}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-2">Runs {dayLabel(start)} → {dayLabel(addDays(start, 29))}</p>
          </Card>

          <Card className="p-4">
            <h2 className="font-bold">3. What you&apos;ll eat this week</h2>
            {hasMenu ? (
              <ul className="mt-3 divide-y divide-line/70">
                {previewDays.map((d) => (
                  <li key={d} className="grid grid-cols-[84px_1fr] gap-2 py-2 text-sm">
                    <span className="font-semibold">{dayLabel(d)}</span>
                    <span className="text-ink-2">
                      <span className="block">🍛 {dish(d, "lunch")?.dish_name ?? "Chef's special thali"}</span>
                      <span className="block">🌙 {dish(d, "dinner")?.dish_name ?? "Chef's special thali"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl bg-canvas p-4 text-sm text-ink-2">Menu is set by the kitchen weekly. Expect a fresh, home-style lunch and dinner every day.</p>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="font-bold">How skipping and credits work</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-ink-2">
              <li>Lunch arrives at {SLOT_INFO.lunch.time}, dinner at {SLOT_INFO.dinner.time}.</li>
              <li>Skip any meal up to 2 hours before — lunch by {SLOT_INFO.lunch.cutoff}, dinner by {SLOT_INFO.dinner.cutoff}. You can undo before the same time.</li>
              <li>When your month ends, skipped meals turn into credit that is taken off your next subscription.</li>
              <li>Credit is valid for 15 days after the month ends. You can&apos;t pause a subscription.</li>
            </ul>
          </Card>
        </div>

        <aside className="md:sticky md:top-6">
          <Card className="p-4">
            <h2 className="font-bold">Price</h2>
            <dl className="mt-3 space-y-2 text-[15px]">
              <div className="flex justify-between"><dt>{diet === "veg" ? "Veg" : "Non-veg"} plan · 60 meals</dt><dd className="font-semibold">{rupees(price)}</dd></div>
              <div className="flex justify-between"><dt>Credits applied</dt><dd className="font-semibold text-veg">{creditTotal > 0 ? "−" + rupees(creditTotal) : rupees(0)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-extrabold"><dt>To pay</dt><dd>{rupees(toPay)}</dd></div>
            </dl>
            {creditTotal === 0 && <p className="mt-2 text-xs text-muted">No credit available right now.</p>}
            <Button size="lg" full className="mt-4 hidden md:inline-flex" onClick={() => setOpen(true)}>Pay {rupees(toPay)}</Button>
          </Card>
        </aside>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Button size="lg" full onClick={() => setOpen(true)}>Pay {rupees(toPay)}</Button>
      </div>

      <PaymentSheet open={open} amountPaise={toPay} title="FlatMeals monthly plan" onClose={closeSheet} onPay={pay}
        lines={[{ label: `${diet === "veg" ? "Veg" : "Non-veg"} plan`, valuePaise: price }, ...(creditTotal > 0 ? [{ label: "Credits applied", valuePaise: -creditTotal }] : [])]} />
    </div>
  );
}
