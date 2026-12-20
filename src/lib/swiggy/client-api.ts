"use client";
// Browser-side helpers for the /api/swiggy/* route handlers. Screens call these; never call Swiggy MCP from the browser.
import type {
  SwiggyAddress, SwiggyRestaurant, SwiggyMenuItem, SwiggyCart, SwiggyCoupon, InstamartProduct, InstamartCart,
  DineoutRestaurant, DineoutSlot, SceneEvent, OrderTracking,
} from "./types";

export class SwiggyApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); this.name = "SwiggyApiError"; }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/swiggy/${path}`, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new SwiggyApiError(body?.error ?? "Something went wrong with Swiggy", res.status, body?.code);
  return body as T;
}
const qs = (o: Record<string, string | boolean | undefined>) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();

export interface SwiggyStatus { mode: "live" | "mock"; connected: boolean; addressId: string | null }

export const swiggyApi = {
  status: () => call<SwiggyStatus>("status"),
  addresses: () => call<SwiggyAddress[]>("addresses"),
  restaurants: (p: { query?: string; vegOnly?: boolean } = {}) => call<SwiggyRestaurant[]>(`restaurants?${qs(p)}`),
  menu: (restaurantId: string, vegOnly?: boolean) => call<SwiggyMenuItem[]>(`menu?${qs({ restaurantId, vegOnly })}`),
  searchMenu: (query: string, vegOnly?: boolean) => call<SwiggyMenuItem[]>(`search-menu?${qs({ query, vegOnly })}`),
  getCart: () => call<SwiggyCart>("cart"),
  updateCart: (restaurantId: string, items: { itemId: string; qty: number }[]) =>
    call<SwiggyCart>("cart", { method: "POST", body: JSON.stringify({ restaurantId, items }) }),
  clearCart: () => call<{ ok: true }>("cart", { method: "DELETE" }),
  coupons: (restaurantId?: string) => call<SwiggyCoupon[]>(`coupons?${qs({ restaurantId })}`),
  track: (orderId: string) => call<OrderTracking>(`track?${qs({ orderId })}`),
  instamartSearch: (query: string) => call<InstamartProduct[]>(`instamart/search?${qs({ query })}`),
  instamartCart: (items: { spinId: string; skuId: string; qty: number }[]) =>
    call<InstamartCart>("instamart/cart", { method: "POST", body: JSON.stringify({ items }) }),
  dineoutSearch: (query?: string) => call<DineoutRestaurant[]>(`dineout/search?${qs({ query })}`),
  dineoutSlots: (restaurantId: string, date: string) => call<DineoutSlot[]>(`dineout/slots?${qs({ restaurantId, date })}`),
  events: (query?: string) => call<SceneEvent[]>(`scenes/search?${qs({ query })}`),
};
