"use client";
// Bottom sheet (mobile) / side panel (desktop) to pick a dish from Swiggy restaurants and menus.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, Search, Star, Store, X } from "lucide-react";
import { Button, EmptyState, Notice, PoweredBy, Skeleton, VegMark } from "@/components/ui";
import { SLOT_INFO, cn, dayLabel, rupees } from "@/lib/format";
import { swiggyApi, SwiggyApiError } from "@/lib/swiggy/client-api";
import type { SwiggyMenuItem, SwiggyRestaurant } from "@/lib/swiggy/types";
import type { Diet, Slot } from "@/lib/types";
import { MAX_QTY, toPicked, type PickedDish } from "./model";
import type { CopyScope } from "./store";
import { useAsync } from "./useAsync";

export interface PickerTarget { date: string; slot: Slot }

function ErrorBox({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (error instanceof SwiggyApiError && error.code === "SWIGGY_AUTH_REQUIRED") {
    return (
      <Notice tone="warn">
        Connect your Swiggy account to browse real restaurant menus.{" "}
        <Link href="/profile" className="font-semibold underline">Go to Profile to connect Swiggy</Link>
      </Notice>
    );
  }
  const msg = error instanceof Error ? error.message : "Something went wrong while loading from Swiggy.";
  return (
    <div className="space-y-3">
      <Notice tone="error">{msg}</Notice>
      <Button variant="secondary" onClick={onRetry}>Try again</Button>
    </div>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
    </div>
  );
}

function DishImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="size-20 shrink-0 rounded-xl object-cover" />;
  }
  return (
    <div aria-hidden className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-2xl font-bold text-brand">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

function DishCard({ item, onAdd }: { item: SwiggyMenuItem; onAdd: (item: SwiggyMenuItem, qty: number) => void }) {
  const [qty, setQty] = useState(1);
  return (
    <li className="rounded-2xl border border-line bg-white p-3">
      <div className="flex gap-3">
        <DishImage src={item.imageUrl} name={item.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <VegMark veg={item.isVeg} className="mt-1" />
            <p className="font-semibold leading-snug">{item.name}</p>
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted"><Store className="size-3.5 shrink-0" aria-hidden />{item.restaurantName}</p>
          {item.description && <p className="mt-1 line-clamp-2 text-sm text-ink-2">{item.description}</p>}
          <p className="mt-1 font-bold">{rupees(item.pricePaise)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center rounded-xl border border-line" role="group" aria-label={`Quantity for ${item.name}`}>
          <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(qty - 1)}
            className="flex size-11 items-center justify-center rounded-l-xl disabled:opacity-40 hover:bg-canvas"><Minus className="size-4" /></button>
          <span className="w-8 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" aria-label="Increase quantity" disabled={qty >= MAX_QTY} onClick={() => setQty(qty + 1)}
            className="flex size-11 items-center justify-center rounded-r-xl disabled:opacity-40 hover:bg-canvas"><Plus className="size-4" /></button>
        </div>
        <Button onClick={() => onAdd(item, qty)} className="flex-1 sm:flex-none">Add · {rupees(item.pricePaise * qty)}</Button>
      </div>
    </li>
  );
}

function DishList({ items, onAdd, diet, empty }: { items: SwiggyMenuItem[]; onAdd: (i: SwiggyMenuItem, q: number) => void; diet: Diet; empty: string }) {
  const shown = useMemo(() => (diet === "veg" ? items.filter((i) => i.isVeg) : items), [items, diet]);
  if (shown.length === 0) return <EmptyState title="Nothing to show" body={empty} />;
  return <ul className="space-y-3">{shown.map((i) => <DishCard key={`${i.restaurantId}-${i.id}`} item={i} onAdd={onAdd} />)}</ul>;
}

function RestaurantRow({ r, onOpen }: { r: SwiggyRestaurant; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3 text-left hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">
        <DishImage src={r.imageUrl} name={r.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{r.name}</p>
          <p className="truncate text-sm text-muted">{r.cuisines.slice(0, 3).join(", ") || "Restaurant"}{r.area ? ` · ${r.area}` : ""}</p>
          <p className="mt-1 flex items-center gap-3 text-sm text-ink-2">
            {r.rating != null && <span className="flex items-center gap-1"><Star className="size-3.5 fill-current text-warn" aria-hidden />{r.rating}</span>}
            {r.isPureVeg && <span className="font-medium text-veg">Pure veg</span>}
          </p>
        </div>
      </button>
    </li>
  );
}

export interface DishPickerProps {
  target: PickerTarget | null; diet: Diet; isWeek: boolean; current?: PickedDish;
  onClose: () => void;
  onSelect: (dish: PickedDish, scope: CopyScope) => void;
}

export function DishPicker({ target, diet, isWeek, current, onClose, onSelect }: DishPickerProps) {
  // Remount per target so the search / restaurant state resets each time.
  if (!target) return null;
  return <PickerBody key={`${target.date}|${target.slot}`} target={target} diet={diet} isWeek={isWeek} current={current} onClose={onClose} onSelect={onSelect} />;
}

function PickerBody({ target, diet, isWeek, current, onClose, onSelect }: Omit<DishPickerProps, "target"> & { target: PickerTarget }) {
  const vegOnly = diet === "veg";
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [restaurant, setRestaurant] = useState<SwiggyRestaurant | null>(null);
  const [scope, setScope] = useState<CopyScope>("slot");
  const slotInfo = SLOT_INFO[target.slot];

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const searching = term.length >= 2;
  const results = useAsync(searching ? `s:${term}:${vegOnly}` : null, () => swiggyApi.searchMenu(term, vegOnly));
  const restaurants = useAsync(!searching && !restaurant ? `r:${vegOnly}` : null, () => swiggyApi.restaurants({ vegOnly }));
  const menu = useAsync(!searching && restaurant ? `m:${restaurant.id}:${vegOnly}` : null, () => swiggyApi.menu(restaurant!.id, vegOnly));

  const add = (item: SwiggyMenuItem, qty: number) => {
    if (vegOnly && !item.isVeg) return;
    onSelect(toPicked(item, qty), scope);
  };

  let body: React.ReactNode;
  if (searching) {
    body = results.loading ? <ListSkeleton /> : results.error ? <ErrorBox error={results.error} onRetry={results.retry} />
      : <DishList items={results.data ?? []} onAdd={add} diet={diet} empty={`No dishes found for “${term}”. Try another word.`} />;
  } else if (restaurant) {
    body = (
      <div className="space-y-3">
        <button type="button" onClick={() => setRestaurant(null)} className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" aria-hidden /> All restaurants
        </button>
        <h3 className="font-bold">{restaurant.name}</h3>
        {menu.loading ? <ListSkeleton /> : menu.error ? <ErrorBox error={menu.error} onRetry={menu.retry} />
          : <DishList items={menu.data ?? []} onAdd={add} diet={diet} empty="This restaurant has no matching dishes right now." />}
      </div>
    );
  } else {
    body = restaurants.loading ? <ListSkeleton /> : restaurants.error ? <ErrorBox error={restaurants.error} onRetry={restaurants.retry} />
      : (restaurants.data ?? []).length === 0 ? <EmptyState title="No restaurants found" body="Try searching for a dish instead." />
      : <ul className="space-y-3">{restaurants.data!.map((r) => <RestaurantRow key={r.id} r={r} onOpen={() => setRestaurant(r)} />)}</ul>;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-label={`Pick a dish for ${slotInfo.label}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/40" tabIndex={-1} />
      <div className={cn("relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-canvas shadow-[var(--shadow-pop)]", "md:max-h-none md:h-full md:w-[480px] md:rounded-none md:rounded-l-3xl")}>
        <div className="flex items-start gap-3 border-b border-line bg-white px-4 py-3 md:rounded-tl-3xl">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">{slotInfo.label} · {dayLabel(target.date)}</h2>
            <p className="text-sm text-muted">Delivered at {slotInfo.time} · {diet === "veg" ? "Veg dishes only" : "Veg & non-veg"}</p>
            {current && <p className="mt-0.5 truncate text-sm text-ink-2">Current: {current.name} × {current.qty}</p>}
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex size-11 items-center justify-center rounded-full hover:bg-canvas"><X className="size-5" /></button>
        </div>

        <div className="space-y-3 bg-white px-4 pb-3">
          <label className="relative block">
            <span className="sr-only">Search dishes</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes — biryani, dosa, paneer…"
              className="h-12 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-base focus-visible:outline-2 focus-visible:outline-brand" />
          </label>
          {isWeek && (
            <fieldset>
              <legend className="mb-1 text-xs font-semibold text-muted">Use this dish for</legend>
              <div className="flex flex-wrap gap-2">
                {([["slot", "Only this meal"], ["same-slot", `All ${slotInfo.label.toLowerCase()}s`], ["all-slots", "Every meal"]] as [CopyScope, string][]).map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={scope === v} onClick={() => setScope(v)}
                    className={cn("min-h-[40px] rounded-full border px-3 text-sm font-semibold", scope === v ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-ink-2")}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <PoweredBy service="food" />
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{body}</div>
      </div>
    </div>
  );
}
