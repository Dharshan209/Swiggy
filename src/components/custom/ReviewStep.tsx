"use client";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, EmptyState, VegMark } from "@/components/ui";
import { SLOT_INFO, dayLabel, rupees } from "@/lib/format";
import type { Slot } from "@/lib/types";
import { MAX_QTY, activePicks, lineTotal, planDates, type Draft } from "./model";
import type { Action } from "./store";

export function ReviewStep({ draft, dispatch, onEdit }: { draft: Draft; dispatch: React.Dispatch<Action>; onEdit: (date: string, slot: Slot) => void }) {
  const picks = activePicks(draft);
  if (picks.length === 0) return <EmptyState title="No meals yet" body="Go back and add at least one dish." />;
  const dates = planDates(draft).filter((d) => picks.some((p) => p.date === d));
  return (
    <div className="space-y-4">
      {dates.map((date) => (
        <Card key={date} className="p-4">
          <h3 className="mb-3 font-bold">{dayLabel(date, { weekday: "long", day: "numeric", month: "short" })}</h3>
          <ul className="divide-y divide-line">
            {picks.filter((p) => p.date === date).map(({ key, slot, dish }) => (
              <li key={key} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-muted">{SLOT_INFO[slot].label} · {SLOT_INFO[slot].time}</p>
                  <p className="flex items-start gap-2 font-semibold leading-snug"><VegMark veg={dish.isVeg} className="mt-1" />{dish.name}</p>
                  <p className="text-sm text-muted">{dish.restaurantName} · {rupees(dish.pricePaise)} each</p>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <div className="flex items-center rounded-xl border border-line" role="group" aria-label={`Quantity for ${dish.name}`}>
                    <button type="button" aria-label="Decrease quantity" disabled={dish.qty <= 1} onClick={() => dispatch({ type: "setQty", key, qty: dish.qty - 1 })} className="flex size-11 items-center justify-center disabled:opacity-40"><Minus className="size-4" /></button>
                    <span className="w-6 text-center font-semibold">{dish.qty}</span>
                    <button type="button" aria-label="Increase quantity" disabled={dish.qty >= MAX_QTY} onClick={() => dispatch({ type: "setQty", key, qty: dish.qty + 1 })} className="flex size-11 items-center justify-center disabled:opacity-40"><Plus className="size-4" /></button>
                  </div>
                  <p className="w-20 text-right font-bold">{rupees(lineTotal(dish))}</p>
                  <button type="button" aria-label={`Change ${dish.name}`} onClick={() => onEdit(date, slot)} className="flex size-11 items-center justify-center rounded-full hover:bg-canvas"><Pencil className="size-4" /></button>
                  <button type="button" aria-label={`Remove ${dish.name}`} onClick={() => dispatch({ type: "remove", key })} className="flex size-11 items-center justify-center rounded-full text-danger hover:bg-nonveg-soft"><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <p className="text-sm text-muted">Each meal can be skipped up to 2 hours before its delivery time from My meals.</p>
    </div>
  );
}
