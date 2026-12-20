import type {
  SwiggyAddress, SwiggyRestaurant, SwiggyMenuItem, SwiggyCart, SwiggyCoupon, InstamartProduct, InstamartCart,
  DineoutRestaurant, DineoutSlot, SceneEvent, OrderTracking,
} from "./types";
import type { Obj } from "./mcp";

// Defensive mappers from raw Swiggy MCP shapes to normalised types. Every field may be missing or renamed.
export const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
export const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);
export const str = (...vs: unknown[]): string | null => {
  for (const v of vs) {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return null;
};
export const num = (...vs: unknown[]): number | null => {
  for (const v of vs) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const n = parseFloat(v.replace(/[₹,\s]/g, "").replace(/[^\d.\-]/g, ""));
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
};

/**
 * PRICE HEURISTIC. Swiggy docs don't state units; real responses look like rupees (249). We return paise:
 *  - integer >= 10000 -> already paise (no single dish/grocery costs Rs 100+ in a student demo; Rs 10,000+ is impossible), keep.
 *  - anything else (incl. decimals like 249.5) -> rupees, x100.
 * Missing/invalid -> 0. If live data proves paise-everywhere, change this one function.
 */
export function toPaise(v: unknown): number {
  const n = num(v);
  if (n === null || n < 0) return 0;
  if (Number.isInteger(n) && n >= 10000) return n;
  return Math.round(n * 100);
}
const paiseOrNull = (...vs: unknown[]): number | null => { const n = num(...vs); return n === null ? null : toPaise(n); };

export function vegFlag(o: Obj, fallback = false): boolean {
  for (const k of ["isVeg", "is_veg", "veg", "isVegetarian"]) {
    const v = o[k];
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v === 1;
    if (typeof v === "string") { const s = v.toLowerCase(); if (["true", "1", "veg", "yes"].includes(s)) return true; if (["false", "0", "non-veg", "nonveg", "non_veg", "no"].includes(s)) return false; }
  }
  const c = str(o.vegClassifier, o.veg_classifier, o.foodType, o.type);
  if (c) { const s = c.toUpperCase(); if (s === "VEG" || s === "VEGETARIAN") return true; if (s.startsWith("NON")) return false; }
  return fallback;
}

export function mapAddress(o: Obj): SwiggyAddress {
  const lat = num(o.latitude, o.lat), lng = num(o.longitude, o.lng, o.lon);
  return {
    id: str(o.id, o.addressId) ?? "",
    label: str(o.addressTag, o.addressCategory, o.tag, o.category) ?? "Address",
    line: str(o.addressLine, o.address, o.fullAddress, o.addressLine1) ?? "",
    ...(lat !== null && lng !== null ? { lat, lng } : {}),
  };
}

export function mapRestaurant(o: Obj): SwiggyRestaurant {
  const cuisines = Array.isArray(o.cuisines) ? o.cuisines.map((c) => str(c)).filter((c): c is string => !!c)
    : (str(o.cuisines, o.cuisine) ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  return {
    id: str(o.id, o.restaurantId, o.restaurant_id) ?? "",
    name: str(o.name) ?? "Restaurant",
    cuisines,
    rating: num(o.avgRating, o.rating, o.avgRatingString),
    deliveryMins: num(o.deliveryTimeMinutes, o.deliveryTime, o.sla),
    costForTwoPaise: paiseOrNull(o.costForTwo, o.costForTwoMessage),
    imageUrl: str(o.imageUrl, o.image),
    isPureVeg: o.veg === true || o.isPureVeg === true || o.pureVeg === true,
    area: str(o.areaName, o.area, o.locality),
  };
}

export function mapMenuItem(o: Obj, ctx: { restaurantId?: string; restaurantName?: string; category?: string | null } = {}): SwiggyMenuItem {
  const hasVariants = o.hasVariants === true;
  void hasVariants; // variants/addons not selectable in this prototype; base price shown
  return {
    id: str(o.id, o.menu_item_id, o.menuItemId, o.itemId) ?? "",
    restaurantId: str(o.restaurantId, o.restaurant_id) ?? ctx.restaurantId ?? "",
    restaurantName: str(o.restaurantName, o.restaurant_name) ?? ctx.restaurantName ?? "",
    name: str(o.name) ?? "Dish",
    description: str(o.description),
    pricePaise: toPaise(o.price ?? o.finalPrice ?? o.defaultPrice),
    isVeg: vegFlag(o),
    imageUrl: str(o.imageUrl, o.image),
    category: str(o.category) ?? ctx.category ?? null,
    rating: num(o.rating, o.avgRating),
  };
}

/** Flattens get_restaurant_menu categories (standard or nested subcategories). */
export function mapMenuCategories(cats: Obj[], ctx: { restaurantId: string; restaurantName: string }): SwiggyMenuItem[] {
  const out: SwiggyMenuItem[] = [];
  const walk = (c: Obj, title: string | null) => {
    const t = str(c.title) ?? title;
    for (const it of arr(c.items)) out.push(mapMenuItem(it, { ...ctx, category: t }));
    for (const sub of arr(c.subcategories)) walk(sub, str(sub.title) ?? t);
  };
  cats.forEach((c) => walk(c, null));
  return out.filter((i) => i.id);
}

export function mapCart(d: Obj): SwiggyCart {
  const pricing = isObj(d.pricing) ? d.pricing : {};
  const r = isObj(d.restaurant) ? d.restaurant : {};
  const lines = arr(d.items).map((i) => {
    const qty = num(i.quantity, i.qty) ?? 1;
    const lineTotal = num(i.final_price, i.finalPrice, i.total, i.subtotal);
    return {
      itemId: str(i.menu_item_id, i.id) ?? "", name: str(i.name) ?? "Item", qty,
      pricePaise: lineTotal !== null ? Math.round(toPaise(lineTotal) / Math.max(qty, 1)) : toPaise(i.price),
      isVeg: vegFlag(i),
    };
  });
  const itemTotal = pricing.item_total !== undefined ? toPaise(pricing.item_total) : lines.reduce((s, l) => s + l.pricePaise * l.qty, 0);
  const toPay = pricing.to_pay !== undefined ? toPaise(pricing.to_pay) : itemTotal;
  const billLines: { label: string; valuePaise: number }[] = [{ label: "Item total", valuePaise: itemTotal }];
  const add = (label: string, ...keys: string[]) => {
    for (const k of keys) if (pricing[k] !== undefined && num(pricing[k]) !== null) { billLines.push({ label, valuePaise: toPaise(pricing[k]) }); return; }
  };
  add("Delivery", "delivery_charge", "delivery_fee");
  add("Packaging", "packaging_fee");
  add("Taxes & charges", "taxes_and_charges", "taxes");
  const disc = num(pricing.coupon_discount, isObj(d.offers) ? d.offers.coupon_discount : null);
  if (disc && disc > 0) billLines.push({ label: "Coupon discount", valuePaise: -toPaise(disc) });
  return {
    restaurantId: str(r.id, d.restaurantId), restaurantName: str(r.name, d.restaurantName),
    lines, itemTotalPaise: itemTotal, feesPaise: Math.max(0, toPay - itemTotal), toPayPaise: toPay, billLines,
  };
}

export function emptyCart(): SwiggyCart {
  return { restaurantId: null, restaurantName: null, lines: [], itemTotalPaise: 0, feesPaise: 0, toPayPaise: 0, billLines: [] };
}

export function mapCoupons(d: Obj): SwiggyCoupon[] {
  const out: SwiggyCoupon[] = [];
  for (const sec of arr(d.coupon_sections)) for (const c of arr(sec.coupons)) {
    if (c.applicable === false) continue;
    const code = str(c.id, c.code); if (!code) continue;
    out.push({ code, title: str(c.title, c.subtitle) ?? code, description: str(c.description, c.subtitle) });
  }
  return out;
}

export function mapInstamartProducts(d: Obj): InstamartProduct[] {
  const out: InstamartProduct[] = [];
  for (const p of arr(d.products)) {
    for (const v of arr(p.variations)) {
      const price = isObj(v.price) ? v.price : {};
      const offer = toPaise(price.offerPrice ?? price.mrp);
      const mrp = toPaise(price.mrp ?? price.offerPrice);
      out.push({
        productId: str(p.productId, p.parentProductId) ?? "", spinId: str(v.spinId) ?? "", skuId: str(v.skuId) ?? "",
        name: str(v.displayName, p.displayName) ?? "Product", quantity: str(v.quantityDescription) ?? "",
        mrpPaise: Math.max(mrp, offer), offerPricePaise: offer, imageUrl: str(v.imageUrl),
        isVeg: vegFlag(v, true), inStock: (v.isInStockAndAvailable ?? p.inStock ?? true) !== false,
      });
    }
  }
  return out.filter((p) => p.spinId && p.skuId);
}

export function mapInstamartCart(d: Obj): InstamartCart {
  const lines = arr(d.items).map((i) => ({
    spinId: str(i.spinId) ?? "", skuId: str(i.skuId) ?? "", name: str(i.itemName, i.name) ?? "Item",
    qty: num(i.quantity) ?? 1, pricePaise: toPaise(i.discountedFinalPrice ?? i.mrp),
  }));
  const bb = isObj(d.billBreakdown) ? d.billBreakdown : {};
  const toPayRaw = isObj(bb.toPay) ? bb.toPay.value : undefined;
  const toPay = num(toPayRaw, d.cartTotalAmount);
  return { lines, toPayPaise: toPay !== null ? toPaise(toPay) : lines.reduce((s, l) => s + l.pricePaise * l.qty, 0) };
}

export function mapDineoutRestaurant(o: Obj): DineoutRestaurant {
  const rating = isObj(o.rating) ? o.rating.value : o.rating ?? o.avgRating;
  const offers = arr(o.offers);
  const deals = arr(o.availableDeals);
  const hl = Array.isArray(o.highlights) ? str(o.highlights[0]) : null;
  return {
    id: str(o.id, o.restaurantId) ?? "", name: str(o.name) ?? "Restaurant",
    cuisines: Array.isArray(o.cuisine) ? o.cuisine.map((c) => str(c)).filter((c): c is string => !!c)
      : Array.isArray(o.cuisines) ? o.cuisines.map((c) => str(c)).filter((c): c is string => !!c) : [],
    rating: num(rating), area: str(o.locality, o.area),
    costForTwoPaise: paiseOrNull(o.costForTwo), imageUrl: str(o.imageUrl),
    offer: str(offers[0]?.offerTitle, offers[0]?.offerDescription, deals[0]?.dealTitle, hl),
  };
}

function istDate(epoch: number): string {
  const ms = epoch < 1e12 ? epoch * 1000 : epoch;
  return new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function mapDineoutSlots(d: Obj, date: string): DineoutSlot[] {
  const all = arr(d.slots);
  const forDate = all.filter((s) => { const t = num(s.reservationTime); return t === null || istDate(t) === date; });
  return (forDate.length ? forDate : all).map((s) => {
    const deals = arr(s.deals);
    const open = deals.find((x) => x.soldOut !== true);
    const inv = num(s.availableInventory);
    return {
      id: str(s.slotId) ?? "", time: str(s.displayTime) ?? "",
      available: (inv === null || inv > 0) && (deals.length === 0 || !!open),
      offer: open ? str(open.title, open.displayFee) : null,
    };
  }).filter((s) => s.id && s.time);
}

export function mapEvents(d: Obj): SceneEvent[] {
  const list = arr(d.events).length ? arr(d.events) : arr(d.suggestions);
  return list.map((e) => ({
    id: str(e.eventId, e.id) ?? "", title: str(e.eventName, e.name, e.title) ?? "Event",
    venue: str(e.venueName, e.location), dateLabel: str(e.date, e.upcomingDate),
    pricePaiseFrom: paiseOrNull(e.price), imageUrl: str(e.imageUrl), category: str(e.category, e.genre),
  })).filter((e) => e.id);
}

const STEPS = ["Order confirmed", "Preparing your food", "Out for delivery", "Delivered"];
export function mapTracking(d: Obj, orderId: string): OrderTracking {
  const o = arr(d.orders)[0] ?? d;
  const status = str(o.orderStatus, o.status) ?? "Placed";
  const s = status.toLowerCase();
  const idx = /deliver(ed)?$|completed/.test(s) && !/out for|on the way|pending/.test(s) ? 3
    : /out for|on the way|picked|dispatch|assigned/.test(s) ? 2
    : /prepar|accept|cook|ready/.test(s) ? 1 : 0;
  return {
    orderId, status, etaMins: num(o.etaMins, o.etaMinutes) ?? (str(o.etaText) ? num(str(o.etaText)!.match(/\d+/)?.[0]) : null),
    steps: STEPS.map((label, i) => ({ label, done: i <= idx })),
  };
}
