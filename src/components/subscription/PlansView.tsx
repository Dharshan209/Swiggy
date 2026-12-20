"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Clock, RotateCcw, Salad, CalendarCheck } from "lucide-react";
import { Card, DietBadge, LinkButton, Notice } from "@/components/ui";
import { cn, dayLabel, rupees } from "@/lib/format";
import type { Diet, PlanPrice, Subscription } from "@/lib/types";

const FALLBACK: PlanPrice[] = [{ diet: "veg", monthly_paise: 750000, meals_per_month: 60 }, { diet: "nonveg", monthly_paise: 850000, meals_per_month: 60 }];

export function PlansView({ prices, active, initialDiet }: { prices: PlanPrice[]; active: Subscription | null; initialDiet: Diet }) {
  const [diet, setDiet] = useState<Diet>(initialDiet);
  const p = (prices.length ? prices : FALLBACK).find((x) => x.diet === diet) ?? FALLBACK[0];
  const perMeal = Math.round(p.monthly_paise / p.meals_per_month);

  return (
    <div className="space-y-6">
      <section className="rounded-card bg-brand-soft p-5 md:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Two ways to eat, zero cooking</h1>
        <p className="mt-2 max-w-xl text-ink-2">Living in a flat is hard enough. Get fixed-time lunch and dinner every day, or build your own meals from Swiggy restaurants.</p>
        <div role="radiogroup" aria-label="Diet" className="mt-4 inline-flex rounded-full bg-white p-1 shadow-card">
          {(["veg", "nonveg"] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={diet === d} onClick={() => setDiet(d)}
              className={cn("h-11 rounded-full px-5 text-[15px] font-semibold transition", diet === d ? (d === "veg" ? "bg-veg text-white" : "bg-nonveg text-white") : "text-ink-2")}>
              {d === "veg" ? "Veg" : "Non-veg"}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Monthly subscription</h2><DietBadge diet={diet} /></div>
          <p className="mt-3 text-3xl font-extrabold">{rupees(p.monthly_paise)}<span className="text-base font-semibold text-muted"> / month</span></p>
          <p className="text-sm text-muted">{p.meals_per_month} meals · {rupees(perMeal, { alwaysDecimals: !Number.isInteger(perMeal / 100) })} per meal</p>
          <ul className="mt-4 space-y-2 text-[15px]">
            {[
              [Clock, "Lunch at 1:00 PM and dinner at 8:30 PM, every day"],
              [CalendarCheck, "Cancel any meal up to 2 hours before delivery"],
              [RotateCcw, "Unused meals become credit for next month"],
              [Check, "Credit stays valid for 15 days"],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof Clock;
              return <li key={i} className="flex gap-2"><I className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{text as string}</li>;
            })}
          </ul>
          <div className="mt-auto pt-5">
            {active ? (
              <div className="space-y-3">
                <Notice tone="ok">You have an active {active.diet === "veg" ? "veg" : "non-veg"} plan until {dayLabel(active.end_date)}.</Notice>
                <LinkButton href="/meals" full size="lg">Go to My meals</LinkButton>
              </div>
            ) : (
              <LinkButton href={`/plans/subscription?diet=${diet}`} full size="lg">Subscribe · {rupees(p.monthly_paise)}</LinkButton>
            )}
          </div>
        </Card>

        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Custom plan</h2><DietBadge diet={diet} /></div>
          <p className="mt-3 text-3xl font-extrabold">Pay per meal</p>
          <p className="text-sm text-muted">Price depends on the dishes you pick</p>
          <ul className="mt-4 space-y-2 text-[15px]">
            {[
              [Salad, "Pick dishes from Swiggy restaurants"],
              [CalendarCheck, "Plan one day or a whole week"],
              [Check, "No lock-in, no monthly commitment"],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof Clock;
              return <li key={i} className="flex gap-2"><I className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{text as string}</li>;
            })}
          </ul>
          <div className="mt-auto pt-5">
            <LinkButton href={`/plans/custom?diet=${diet}`} variant="secondary" full size="lg">Build my own plan</LinkButton>
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[460px] text-left text-sm">
          <caption className="sr-only">Subscription compared with custom plan</caption>
          <thead><tr className="border-b border-line bg-canvas"><th className="p-3 font-semibold"> </th><th className="p-3 font-semibold">Subscription</th><th className="p-3 font-semibold">Custom</th></tr></thead>
          <tbody className="[&_td]:p-3 [&_th]:p-3 [&_th]:font-semibold [&_tr]:border-b [&_tr]:border-line/60">
            <tr><th scope="row">Cost per meal</th><td>{rupees(perMeal, { alwaysDecimals: perMeal % 100 !== 0 })}</td><td>Price of the dish you pick</td></tr>
            <tr><th scope="row">Flexibility</th><td>Skip a meal until 2h before</td><td>Choose every dish, day or week</td></tr>
            <tr><th scope="row">Credits</th><td>Skipped meals → credit (15 days)</td><td>None</td></tr>
          </tbody>
        </table>
      </Card>
      <p className="text-center text-sm text-muted">Demo prototype — <Link href="/credits" className="font-semibold text-brand">see your credits</Link></p>
    </div>
  );
}
