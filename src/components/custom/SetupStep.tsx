"use client";
import { CalendarDays, Clock, Leaf, Drumstick } from "lucide-react";
import { Card, Button, Notice, VegMark } from "@/components/ui";
import { SLOT_INFO, addDays, cn, dayLabel } from "@/lib/format";
import type { Diet, Slot } from "@/lib/types";
import { ALL_OFFSETS, ALL_SLOTS, maxStartDate, tomorrowIST, type Draft, type PlanType } from "./model";
import type { Action } from "./store";

const seg = "flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-[15px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const segOn = "border-brand bg-brand-soft text-brand";
const segOff = "border-line bg-white text-ink-2 hover:bg-canvas";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function SetupStep({ draft, dispatch, onNext }: { draft: Draft; dispatch: React.Dispatch<Action>; onNext: () => void }) {
  const min = tomorrowIST();
  const max = maxStartDate();
  const week = draft.planType === "week";
  const startOk = draft.startDate >= min && draft.startDate <= max;
  const daysOk = !week || draft.offsets.length > 0;
  const canNext = startOk && daysOk && draft.slots.length > 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card className="space-y-6 p-4 md:p-6">
        <Section title="How long is your plan?">
          <div className="flex gap-2" role="radiogroup" aria-label="Plan length">
            {([["day", "One day"], ["week", "One week (up to 7 days)"]] as [PlanType, string][]).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={draft.planType === v}
                onClick={() => dispatch({ type: "setPlanType", planType: v })} className={cn(seg, draft.planType === v ? segOn : segOff)}>
                {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Veg or non-veg?">
          <div className="flex gap-2" role="radiogroup" aria-label="Diet mode">
            {([["veg", "Veg", Leaf], ["nonveg", "Non-veg", Drumstick]] as [Diet, string, typeof Leaf][]).map(([v, label, Icon]) => (
              <button key={v} type="button" role="radio" aria-checked={draft.diet === v}
                onClick={() => dispatch({ type: "setDiet", diet: v })} className={cn(seg, draft.diet === v ? segOn : segOff)}>
                <VegMark veg={v === "veg"} /> <Icon className="size-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">
            {draft.diet === "veg" ? "Only vegetarian dishes will be shown, and non-veg can't be added." : "You'll see both veg and non-veg dishes."}
          </p>
        </Section>

        <Section title={week ? "Start date" : "Which day?"}>
          <label className="block">
            <span className="sr-only">Date</span>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
              <input type="date" min={min} max={max} value={draft.startDate}
                onChange={(e) => e.target.value && dispatch({ type: "setStart", date: e.target.value })}
                className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-base focus-visible:outline-2 focus-visible:outline-brand md:w-72" />
            </div>
          </label>
          <p className="text-sm text-muted">Pick from tomorrow ({dayLabel(min)}) up to {dayLabel(max)}.</p>
          {!startOk && <Notice tone="error">Choose a date between {dayLabel(min)} and {dayLabel(max)}.</Notice>}
        </Section>

        {week && (
          <Section title="Which days?">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {ALL_OFFSETS.map((o) => {
                const date = addDays(draft.startDate, o);
                const on = draft.offsets.includes(o);
                return (
                  <button key={o} type="button" aria-pressed={on} onClick={() => dispatch({ type: "toggleOffset", offset: o })}
                    className={cn("flex min-h-[56px] flex-col items-center justify-center rounded-xl border text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand", on ? segOn : segOff)}>
                    <span>{dayLabel(date, { weekday: "short" })}</span>
                    <span className="text-xs font-medium opacity-80">{dayLabel(date, { day: "numeric", month: "short" })}</span>
                  </button>
                );
              })}
            </div>
            {!daysOk && <Notice tone="error">Select at least one day.</Notice>}
          </Section>
        )}

        <Section title="Which meals?">
          <div className="grid gap-2 sm:grid-cols-2">
            {ALL_SLOTS.map((s: Slot) => {
              const on = draft.slots.includes(s);
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => dispatch({ type: "toggleSlot", slot: s })}
                  className={cn("flex min-h-[56px] items-center justify-between rounded-xl border px-4 text-left focus-visible:outline-2 focus-visible:outline-brand", on ? segOn : segOff)}>
                  <span className="font-semibold">{SLOT_INFO[s].label}</span>
                  <span className="flex items-center gap-1 text-sm"><Clock className="size-4" aria-hidden /> {SLOT_INFO[s].time}</span>
                </button>
              );
            })}
          </div>
          {draft.slots.length === 0 && <Notice tone="error">Select lunch, dinner or both.</Notice>}
        </Section>

        <Notice>
          Delivery times are fixed: lunch at {SLOT_INFO.lunch.time}, dinner at {SLOT_INFO.dinner.time}. You can skip any meal up to 2 hours before
          delivery (lunch by {SLOT_INFO.lunch.cutoff}, dinner by {SLOT_INFO.dinner.cutoff}).
        </Notice>
      </Card>

      <div className="sticky bottom-[68px] z-20 md:static">
        <Button size="lg" full disabled={!canNext} onClick={onNext}>Choose your dishes</Button>
      </div>
    </div>
  );
}
