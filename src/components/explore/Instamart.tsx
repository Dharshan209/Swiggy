"use client";
import { useState } from "react";
import { Minus, Plus, Search, ShoppingBasket } from "lucide-react";
import { swiggyApi } from "@/lib/swiggy/client-api";
import type { InstamartProduct } from "@/lib/swiggy/types";
import { Button, EmptyState, PoweredBy, VegMark } from "@/components/ui";
import { rupees } from "@/lib/format";
import { CardSkeletons, ErrorNotice, SectionHead, Thumb } from "./shared";

const CHIPS = ["Milk", "Bread", "Eggs", "Maggi", "Rice", "Atta", "Onions", "Coffee"];

export function Instamart() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<InstamartProduct[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [cart, setCart] = useState<Record<string, { p: InstamartProduct; qty: number }>>({});
  const [total, setTotal] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [cartError, setCartError] = useState<unknown>(null);

  async function search(q: string) {
    const term = q.trim();
    if (!term) return;
    setQuery(term);
    setLoading(true);
    setError(null);
    try { setProducts(await swiggyApi.instamartSearch(term)); }
    catch (e) { setError(e); setProducts(null); }
    finally { setLoading(false); }
  }

  async function setQty(p: InstamartProduct, qty: number) {
    const next = { ...cart };
    if (qty <= 0) delete next[p.skuId]; else next[p.skuId] = { p, qty };
    setCart(next);
    setSyncing(true);
    setCartError(null);
    try {
      const lines = Object.values(next).map(({ p: x, qty: q }) => ({ spinId: x.spinId, skuId: x.skuId, qty: q }));
      if (lines.length === 0) { setTotal(null); }
      else { const res = await swiggyApi.instamartCart(lines); setTotal(res.toPayPaise); }
    } catch (e) { setCartError(e); }
    finally { setSyncing(false); }
  }

  const count = Object.values(cart).reduce((s, l) => s + l.qty, 0);

  return (
    <section>
      <SectionHead title="Flat essentials on Instamart" subtitle="Run out of milk at 11 PM? Build a basket here." />
      <PoweredBy service="instamart" className="mb-3" />
      <form onSubmit={(e) => { e.preventDefault(); search(query); }} className="relative mb-3" role="search">
        <label htmlFor="im-q" className="sr-only">Search Instamart</label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input id="im-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search groceries"
          className="h-12 w-full rounded-xl border border-line bg-white pl-11 pr-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
      </form>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {CHIPS.map((c) => (
          <button key={c} onClick={() => search(c)} className="min-h-11 shrink-0 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-brand hover:text-brand">{c}</button>
        ))}
      </div>

      {loading && <CardSkeletons />}
      {error != null && <ErrorNotice error={error} />}
      {!loading && !error && products && products.length === 0 && <EmptyState title="Nothing found" body="Try another word, like “milk” or “atta”." />}
      {!loading && products && products.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {products.map((p) => {
            const qty = cart[p.skuId]?.qty ?? 0;
            return (
              <li key={p.skuId} className="flex flex-col rounded-card border border-line bg-white p-3 shadow-card">
                <Thumb src={p.imageUrl} className="mb-2 aspect-square w-full rounded-xl object-cover" />
                <p className="flex items-start gap-1.5 text-sm font-semibold"><VegMark veg={p.isVeg} className="mt-0.5" /><span className="line-clamp-2">{p.name}</span></p>
                <p className="text-xs text-muted">{p.quantity}</p>
                <div className="mt-auto flex items-end justify-between pt-2">
                  <p className="font-bold">{rupees(p.offerPricePaise)}{p.mrpPaise > p.offerPricePaise && <span className="ml-1 text-xs font-normal text-muted line-through">{rupees(p.mrpPaise)}</span>}</p>
                </div>
                {!p.inStock ? <p className="mt-2 text-sm font-semibold text-muted">Out of stock</p> : qty === 0 ? (
                  <Button size="sm" variant="secondary" className="mt-2 !h-11" onClick={() => setQty(p, 1)}>Add</Button>
                ) : (
                  <div className="mt-2 flex h-11 items-center justify-between rounded-xl bg-brand text-white">
                    <button aria-label={`Remove one ${p.name}`} onClick={() => setQty(p, qty - 1)} className="inline-flex size-11 items-center justify-center"><Minus className="size-4" /></button>
                    <span aria-live="polite" className="font-bold">{qty}</span>
                    <button aria-label={`Add one more ${p.name}`} onClick={() => setQty(p, qty + 1)} className="inline-flex size-11 items-center justify-center"><Plus className="size-4" /></button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cartError != null && <div className="mt-3"><ErrorNotice error={cartError} /></div>}
      {count > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-card bg-ink p-4 text-white">
          <ShoppingBasket className="size-6" aria-hidden />
          <div className="flex-1">
            <p className="font-bold">{count} {count === 1 ? "item" : "items"}</p>
            <p className="text-sm text-white/70">{syncing ? "Updating total…" : total != null ? `Total ${rupees(total)}` : ""}</p>
          </div>
          <p className="max-w-40 text-right text-xs text-white/70">Checkout happens in the Instamart app.</p>
        </div>
      )}
    </section>
  );
}
