"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Ticket, Store } from "lucide-react";
import { swiggyApi } from "@/lib/swiggy/client-api";
import type { DineoutRestaurant, SwiggyCoupon } from "@/lib/swiggy/types";
import { PoweredBy } from "@/components/ui";

/** Horizontal strip of Swiggy extras. Silent if the API fails or has nothing. */
export function SwiggyStrip() {
  const [coupons, setCoupons] = useState<SwiggyCoupon[]>([]);
  const [dineout, setDineout] = useState<DineoutRestaurant[]>([]);

  useEffect(() => {
    let alive = true;
    swiggyApi.coupons().then((c) => alive && setCoupons(c.slice(0, 4))).catch(() => {});
    swiggyApi.dineoutSearch().then((d) => alive && setDineout(d.slice(0, 3))).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!coupons.length && !dineout.length) return null;
  return (
    <section aria-label="From Swiggy">
      <div className="mb-2 flex items-end justify-between">
        <h2 className="text-lg font-bold">From Swiggy</h2>
        <Link href="/explore" className="text-sm font-semibold text-brand">See all</Link>
      </div>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        {coupons.map((c) => (
          <Link href="/explore" key={c.code} className="w-64 shrink-0 snap-start rounded-card border border-dashed border-brand/50 bg-brand-soft p-4">
            <Ticket className="mb-2 size-5 text-brand" aria-hidden />
            <p className="font-bold">{c.code}</p>
            <p className="line-clamp-2 text-sm text-ink-2">{c.title}</p>
          </Link>
        ))}
        {dineout.map((d) => (
          <Link href="/explore" key={d.id} className="w-64 shrink-0 snap-start rounded-card border border-line bg-white p-4 shadow-card">
            <Store className="mb-2 size-5 text-brand" aria-hidden />
            <p className="truncate font-bold">{d.name}</p>
            <p className="truncate text-sm text-muted">{[d.cuisines.slice(0, 2).join(", "), d.area].filter(Boolean).join(" · ")}</p>
            {d.offer && <p className="mt-1 text-sm font-semibold text-veg">{d.offer}</p>}
            <p className="mt-1 text-xs font-semibold text-brand">Dineout</p>
          </Link>
        ))}
      </div>
      <PoweredBy service="food" className="mt-1" />
    </section>
  );
}
