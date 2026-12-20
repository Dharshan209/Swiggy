// Plan model + pure helpers for the custom-plan builder. Money is in paise.
import { addDays, todayIST } from "@/lib/format";
import type { CustomOrderItemInput, Diet, Slot } from "@/lib/types";
import type { SwiggyMenuItem } from "@/lib/swiggy/types";

export type PlanType = "day" | "week";
export type Step = "setup" | "fill" | "review" | "done";

export const MAX_QTY = 3;
export const MAX_START_OFFSET = 14; // start date: tomorrow … +14 days
/** Subscription per-meal price in paise (₹7,500 / 60 and ₹8,500 / 60), for comparison only. */
export const SUB_PER_MEAL: Record<Diet, number> = { veg: 12500, nonveg: Math.round(850000 / 60) };

export interface PickedDish {
  itemId: string; restaurantId: string; restaurantName: string; name: string; description: string | null;
  isVeg: boolean; pricePaise: number; imageUrl: string | null; qty: number;
}

export interface Draft {
  planType: PlanType; diet: Diet; startDate: string;
  /** Day offsets from startDate that are part of a week plan (0–6). Ignored for a one-day plan. */
  offsets: number[]; slots: Slot[];
  /** key = `${date}|${slot}` */
  picks: Record<string, PickedDish>;
}

export const ALL_OFFSETS = [0, 1, 2, 3, 4, 5, 6];
export const ALL_SLOTS: Slot[] = ["lunch", "dinner"];
export const tomorrowIST = () => addDays(todayIST(), 1);
export const maxStartDate = () => addDays(todayIST(), MAX_START_OFFSET + 1);

export const pickKey = (date: string, slot: Slot) => `${date}|${slot}`;

export function defaultDraft(diet: Diet): Draft {
  return { planType: "day", diet, startDate: tomorrowIST(), offsets: ALL_OFFSETS, slots: ALL_SLOTS, picks: {} };
}

/** Dates covered by the plan, sorted. */
export function planDates(d: Draft): string[] {
  if (d.planType === "day") return [d.startDate];
  return [...d.offsets].sort((a, b) => a - b).map((o) => addDays(d.startDate, o));
}

export function planSlots(d: Draft): Slot[] {
  return ALL_SLOTS.filter((s) => d.slots.includes(s));
}

export interface Cell { date: string; slot: Slot; key: string }
export function planCells(d: Draft): Cell[] {
  const cells: Cell[] = [];
  for (const date of planDates(d)) for (const slot of planSlots(d)) cells.push({ date, slot, key: pickKey(date, slot) });
  return cells;
}

/** Picks that are part of the current plan, in date/slot order. */
export function activePicks(d: Draft): Array<Cell & { dish: PickedDish }> {
  return planCells(d).flatMap((c) => (d.picks[c.key] ? [{ ...c, dish: d.picks[c.key] }] : []));
}

export const lineTotal = (p: PickedDish) => p.pricePaise * p.qty;
export const totalPaise = (d: Draft) => activePicks(d).reduce((s, p) => s + lineTotal(p.dish), 0);

export function toPicked(item: SwiggyMenuItem, qty: number): PickedDish {
  return {
    itemId: item.id, restaurantId: item.restaurantId, restaurantName: item.restaurantName, name: item.name,
    description: item.description, isVeg: item.isVeg, pricePaise: item.pricePaise, imageUrl: item.imageUrl, qty,
  };
}

export function toInputs(d: Draft): CustomOrderItemInput[] {
  return activePicks(d).map(({ date, slot, dish }) => ({
    item_date: date, slot, swiggy_restaurant_id: dish.restaurantId, restaurant_name: dish.restaurantName,
    swiggy_item_id: dish.itemId, item_name: dish.name, is_veg: dish.isVeg, price_paise: dish.pricePaise,
    qty: dish.qty, image_url: dish.imageUrl,
  }));
}

/** Returns a plain-words problem with the plan, or null if it can be paid for. */
export function validate(d: Draft): string | null {
  const picks = activePicks(d);
  if (picks.length === 0) return "Pick at least one meal to continue.";
  if (d.startDate < tomorrowIST()) return "Start date can't be in the past — pick tomorrow or later.";
  if (d.planType === "week" && d.offsets.length === 0) return "Select at least one day.";
  if (d.slots.length === 0) return "Select lunch, dinner or both.";
  if (d.diet === "veg" && picks.some((p) => !p.dish.isVeg)) return "Veg mode can't include non-veg dishes. Remove them or switch to non-veg.";
  if (picks.some((p) => p.dish.qty < 1 || p.dish.qty > MAX_QTY)) return `Quantity must be between 1 and ${MAX_QTY}.`;
  return null;
}
