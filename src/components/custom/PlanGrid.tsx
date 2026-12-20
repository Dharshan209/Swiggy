"use client";
import { Clock, Copy, Plus, X } from "lucide-react";
import { Button, Card, VegMark } from "@/components/ui";
import { SLOT_INFO, cn, dayLabel, rupees } from "@/lib/format";
import type { Slot } from "@/lib/types";
import { lineTotal, pickKey, planDates, planSlots, type Draft } from "./model";
import type { Action } from "./store";

function SlotCell({ date, slot, draft, dispatch, onOpen }: {
  date: string; slot: Slot; draft: Draft; dispatch: React.Dispatch<Action>; onOpen: (date: string, slot: Slot) => void;
}) {
  const key = pickKey(date, slot);
  const dish = draft.picks[key];
  const info = SLOT_INFO[slot];
  if (!dish) {
    return (
      <button type="button" onClick={() => onOpen(date, slot)} aria-label={`Add ${info.label} dish for ${dayLabel(date)}`}
        className="flex min-h-[84px] w-full flex-col items-start justify-center gap-1 rounded-2xl border-2 border-dashed border-line bg-white px-4 text-left hover:border-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Clock className="size-3.5" aria-hidden />{info.label} · {info.time}</span>
        <span className="flex items-center gap-1.5 font-semibold text-brand"><Plus className="size-4" aria-hidden />Add dish</span>
      </button>
    );
  }
  return (
    <div className="relative rounded-2xl border border-line bg-white shadow-card">
      <button type="button" onClick={() => onOpen(date, slot)} aria-label={`Change ${info.label} dish for ${dayLabel(date)}: ${dish.name}`}
        className="flex min-h-[84px] w-full flex-col items-start justify-center gap-0.5 rounded-2xl px-4 py-3 pr-11 text-left hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Clock className="size-3.5" aria-hidden />{info.label} · {info.time}</span>
        <span className="flex items-start gap-2 font-semibold leading-snug"><VegMark veg={dish.isVeg} className="mt-1" /><span>{dish.name}{dish.qty > 1 && ` × ${dish.qty}`}</span></span>
        <span className="text-sm text-muted">{dish.restaurantName} · {rupees(lineTotal(dish))}</span>
      </button>
      <button type="button" aria-label={`Remove ${dish.name} from ${info.label} on ${dayLabel(date)}`} onClick={() => dispatch({ type: "remove", key })}
        className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full text-muted hover:bg-nonveg-soft hover:text-danger">
        <X className="size-4" />
      </button>
    </div>
  );
}

export function PlanGrid({ draft, dispatch, onOpen }: { draft: Draft; dispatch: React.Dispatch<Action>; onOpen: (date: string, slot: Slot) => void }) {
  const dates = planDates(draft);
  const slots = planSlots(draft);
  const week = draft.planType === "week" && dates.length > 1;
  const firstHasPick = slots.some((s) => draft.picks[pickKey(dates[0], s)]);

  return (
    <div className="space-y-4">
      {week && (
        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-2">Short on time? Fill the first day, then repeat it for the whole week. You can still change any meal.</p>
          <Button variant="secondary" disabled={!firstHasPick} onClick={() => dispatch({ type: "repeatFirstDay" })} className="shrink-0">
            <Copy className="size-4" aria-hidden /> Use the same plan for every day
          </Button>
        </Card>
      )}
      <ul className="space-y-3">
        {dates.map((date) => (
          <li key={date}>
            <Card className="p-3 md:grid md:grid-cols-[150px_1fr] md:items-center md:gap-4 md:p-4">
              <h3 className="mb-2 font-bold md:mb-0">{dayLabel(date, { weekday: "long" })}<span className="block text-sm font-medium text-muted">{dayLabel(date, { day: "numeric", month: "short" })}</span></h3>
              <div className={cn("grid gap-3", slots.length > 1 && "sm:grid-cols-2")}>
                {slots.map((s) => <SlotCell key={s} date={date} slot={s} draft={draft} dispatch={dispatch} onOpen={onOpen} />)}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
