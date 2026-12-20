"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { Button, Notice, PoweredBy, Skeleton, VegMark } from "@/components/ui";
import { cn, dayLabel, rupees, SLOT_INFO } from "@/lib/format";
import { swiggyApi, SwiggyApiError } from "@/lib/swiggy/client-api";
import type { SwiggyMenuItem, SwiggyRestaurant } from "@/lib/swiggy/types";
import type { DailyMenu, Diet, Slot } from "@/lib/types";

export type DishFields = Pick<DailyMenu, "dish_name" | "description" | "image_url" | "restaurant_name" | "swiggy_restaurant_id" | "swiggy_item_id">;
export interface Cell { date: string; slot: Slot; diet: Diet }

function ErrorNotice({ err }: { err: unknown }) {
  if (err instanceof SwiggyApiError && err.code === "SWIGGY_AUTH_REQUIRED")
    return <Notice tone="warn">Connect your Swiggy account to browse restaurants. <Link href="/profile" className="font-semibold underline">Go to profile</Link></Notice>;
  return <Notice tone="error">{err instanceof Error ? err.message : "Something went wrong. Please try again."}</Notice>;
}

function DishRow({ item, onPick }: { item: SwiggyMenuItem; onPick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onPick} className="flex w-full items-center gap-3 rounded-xl border border-line bg-white p-3 text-left hover:bg-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.imageUrl ? <img src={item.imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" /> : <div className="size-14 shrink-0 rounded-lg bg-brand-soft" />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold"><VegMark veg={item.isVeg} /><span className="truncate">{item.name}</span></p>
          <p className="truncate text-xs text-muted">{item.restaurantName} · {rupees(item.pricePaise)}</p>
        </div>
        <span className="text-sm font-semibold text-brand">Use</span>
      </button>
    </li>
  );
}

/** Side panel for choosing a dish for one menu cell. */
export function DishPicker({ cell, current, saving, error, onClose, onSave, onClear }: {
  cell: Cell; current: DailyMenu | null; saving: boolean; error: string | null;
  onClose(): void; onSave(d: DishFields): void; onClear(): void;
}) {
  const vegOnly = cell.diet === "veg";
  const [tab, setTab] = useState<"swiggy" | "house">("swiggy");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SwiggyMenuItem[] | null>(null);
  const [restaurants, setRestaurants] = useState<SwiggyRestaurant[] | null>(null);
  const [restaurant, setRestaurant] = useState<SwiggyRestaurant | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [name, setName] = useState(current && !current.swiggy_item_id ? current.dish_name : "");
  const [desc, setDesc] = useState(current && !current.swiggy_item_id ? current.description ?? "" : "");

  async function run<T>(fn: () => Promise<T>, set: (v: T) => void) {
    setBusy(true); setErr(null);
    try { set(await fn()); } catch (e) { setErr(e); } finally { setBusy(false); }
  }
  // Browse restaurants on open.
  useEffect(() => {
    let live = true;
    swiggyApi.restaurants({ vegOnly }).then((r) => live && setRestaurants(r)).catch((e) => live && setErr(e));
    return () => { live = false; };
  }, [vegOnly]);

  const visible = (list: SwiggyMenuItem[]) => (vegOnly ? list.filter((i) => i.isVeg) : list);
  const pick = (i: SwiggyMenuItem) => {
    if (vegOnly && !i.isVeg) return;
    onSave({ dish_name: i.name, description: i.description, image_url: i.imageUrl, restaurant_name: i.restaurantName, swiggy_restaurant_id: i.restaurantId, swiggy_item_id: i.id });
  };
  const search = (e: React.FormEvent) => {
    e.preventDefault(); setRestaurant(null);
    if (query.trim()) run(() => swiggyApi.searchMenu(query.trim(), vegOnly), (r) => setItems(visible(r)));
  };
  const open = (r: SwiggyRestaurant) => { setRestaurant(r); setItems(null); run(() => swiggyApi.menu(r.id, vegOnly), (m) => setItems(visible(m))); };

  const tabCls = (on: boolean) => cn("h-11 flex-1 border-b-2 text-sm font-semibold", on ? "border-brand text-brand" : "border-transparent text-muted");
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Choose a dish" onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-canvas shadow-pop">
        <div className="flex items-start gap-3 border-b border-line bg-white p-4">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{SLOT_INFO[cell.slot].label} · {dayLabel(cell.date)}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted"><VegMark veg={vegOnly} /> {vegOnly ? "Veg only" : "Non-veg menu"}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-10 items-center justify-center rounded-full hover:bg-canvas"><X className="size-5" /></button>
        </div>
        <div className="flex border-b border-line bg-white" role="tablist">
          <button role="tab" aria-selected={tab === "swiggy"} className={tabCls(tab === "swiggy")} onClick={() => setTab("swiggy")}>From Swiggy restaurants</button>
          <button role="tab" aria-selected={tab === "house"} className={tabCls(tab === "house")} onClick={() => setTab("house")}>House dish</button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {error && <Notice tone="error">{error}</Notice>}
          {current && <Notice tone="info">Current: <b>{current.dish_name}</b>{current.restaurant_name ? ` · ${current.restaurant_name}` : ""}</Notice>}
          {tab === "swiggy" ? (
            <>
              <form onSubmit={search} className="flex gap-2">
                <label className="sr-only" htmlFor="dish-q">Search dishes</label>
                <input id="dish-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes, e.g. paneer thali"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-brand" />
                <Button type="submit" loading={busy && !restaurant} aria-label="Search"><Search className="size-4" /></Button>
              </form>
              <PoweredBy service="food" />
              {err != null && <ErrorNotice err={err} />}
              {restaurant && (
                <button type="button" className="flex items-center gap-2 text-sm font-semibold text-brand" onClick={() => { setRestaurant(null); setItems(null); }}>
                  <ArrowLeft className="size-4" /> {restaurant.name}
                </button>
              )}
              {busy && <div className="space-y-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}
              {!busy && items && (items.length ? <ul className="space-y-2">{items.map((i) => <DishRow key={i.id} item={i} onPick={() => pick(i)} />)}</ul>
                : <p className="text-sm text-muted">No {vegOnly ? "veg " : ""}dishes found.</p>)}
              {!busy && !items && restaurants && (
                <ul className="space-y-2">
                  {restaurants.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => open(r)} className="w-full rounded-xl border border-line bg-white p-3 text-left hover:bg-canvas">
                        <p className="font-semibold">{r.name}</p>
                        <p className="truncate text-xs text-muted">{r.cuisines.join(", ")}{r.rating ? ` · ★ ${r.rating}` : ""}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!busy && !items && !restaurants && err == null && <Skeleton className="h-20" />}
            </>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave({ dish_name: name.trim(), description: desc.trim() || null, image_url: null, restaurant_name: null, swiggy_restaurant_id: null, swiggy_item_id: null }); }}>
              <label className="block text-sm font-medium">Dish name
                <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px]" />
              </label>
              <label className="block text-sm font-medium">Description
                <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px]" />
              </label>
              {vegOnly && <p className="text-xs text-muted">This is a veg cell: make sure the dish contains no meat, fish or egg.</p>}
              <Button type="submit" full loading={saving} disabled={!name.trim()}>Save house dish</Button>
            </form>
          )}
        </div>
        {current && (
          <div className="border-t border-line bg-white p-3">
            <Button variant="danger" full loading={saving} onClick={onClear}>Remove dish from this cell</Button>
          </div>
        )}
      </aside>
    </div>
  );
}
