import "server-only";
import type {
  SwiggyGateway, SwiggyRestaurant, SwiggyMenuItem, SwiggyCart, InstamartProduct, InstamartCart, SceneEvent, OrderTracking, DineoutSlot,
} from "./types";
import { RESTAURANTS, type MockRestaurant } from "./fixtures/food";
import { PRODUCTS, DINEOUT, SLOT_TIMES, EVENTS, COUPONS } from "./fixtures/extras";

export const MOCK_ADDRESS_ID = "mock-addr-1";
const P = (rupees: number) => Math.round(rupees * 100);
const wait = () => new Promise<void>((r) => setTimeout(r, 150 + Math.random() * 250));
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const norm = (s: string) => s.toLowerCase();

// Per-user in-memory carts (survive HMR through globalThis).
interface FoodCartState { restaurantId: string; lines: Map<string, number> }
const store = globalThis as unknown as { __swgMock?: { food: Map<string, FoodCartState>; im: Map<string, Map<string, number>> } };
const carts = (store.__swgMock ??= { food: new Map(), im: new Map() });

const dishId = (r: MockRestaurant, i: number) => `${r.id}-d${i + 1}`;
function menuOf(r: MockRestaurant): SwiggyMenuItem[] {
  return r.dishes.map(([name, price, veg, category, description], i) => ({
    id: dishId(r, i), restaurantId: r.id, restaurantName: r.name, name, description, pricePaise: P(price), isVeg: veg,
    imageUrl: null, category, rating: Math.round((r.rating - 0.3 + ((hash(name) % 7) / 10)) * 10) / 10,
  }));
}
const ALL_ITEMS = RESTAURANTS.flatMap(menuOf);
const toRestaurant = (r: MockRestaurant): SwiggyRestaurant => ({
  id: r.id, name: r.name, cuisines: r.cuisines, rating: r.rating, deliveryMins: r.mins, costForTwoPaise: P(r.costForTwo),
  imageUrl: null, isPureVeg: r.pureVeg, area: r.area,
});

function buildCart(userKey: string): SwiggyCart {
  const c = carts.food.get(userKey);
  const r = c && RESTAURANTS.find((x) => x.id === c.restaurantId);
  if (!c || !r || c.lines.size === 0) return { restaurantId: null, restaurantName: null, lines: [], itemTotalPaise: 0, feesPaise: 0, toPayPaise: 0, billLines: [] };
  const items = new Map(menuOf(r).map((m) => [m.id, m]));
  const lines = [...c.lines].flatMap(([itemId, qty]) => {
    const m = items.get(itemId);
    return m ? [{ itemId, name: m.name, qty, pricePaise: m.pricePaise, isVeg: m.isVeg }] : [];
  });
  const itemTotal = lines.reduce((s, l) => s + l.pricePaise * l.qty, 0);
  const packaging = P(20);
  return {
    restaurantId: r.id, restaurantName: r.name, lines, itemTotalPaise: itemTotal, feesPaise: packaging, toPayPaise: itemTotal + packaging,
    billLines: [
      { label: "Item total", valuePaise: itemTotal },
      { label: "Packaging", valuePaise: packaging },
      { label: "Delivery (student plan)", valuePaise: 0 },
    ],
  };
}

function istNow(): Date { return new Date(Date.now() + 5.5 * 3600_000); }
function eventDate(offset: number, time: string): string {
  const d = istNow();
  // Next Saturday + offset (0 = Sat, 1 = Sun, 2 = Mon...) keeps demo events on the coming weekend.
  const toSat = (6 - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + toSat + offset);
  const day = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return `${day} · ${time}`;
}

export function createMockGateway(userKey: string): SwiggyGateway {
  return {
    mode: "mock",

    async getAddresses() {
      await wait();
      return [
        { id: MOCK_ADDRESS_ID, label: "Home", line: "Flat 302, Green Residency, Neeladri Road, Electronic City Phase 1, Bengaluru 560100", lat: 12.8456, lng: 77.6603 },
        { id: "mock-addr-2", label: "Friends", line: "Flat 12, Sai Nivas, 27th Main, HSR Layout Sector 2, Bengaluru 560102", lat: 12.9116, lng: 77.6474 },
      ];
    },

    async searchRestaurants({ query, vegOnly }) {
      await wait();
      const q = norm(query ?? "").trim();
      return RESTAURANTS.filter((r) => {
        if (vegOnly && !r.dishes.some((d) => d[2])) return false;
        if (!q) return true;
        return norm(r.name).includes(q) || r.cuisines.some((c) => norm(c).includes(q)) || r.dishes.some((d) => norm(d[0]).includes(q));
      }).map(toRestaurant);
    },

    async getRestaurantMenu({ restaurantId, vegOnly }) {
      await wait();
      const r = RESTAURANTS.find((x) => x.id === restaurantId);
      if (!r) throw new Error("We couldn't find that restaurant");
      return menuOf(r).filter((m) => !vegOnly || m.isVeg);
    },

    async searchMenu({ query, vegOnly }) {
      await wait();
      const q = norm(query).trim();
      return ALL_ITEMS.filter((m) => (!vegOnly || m.isVeg) && (!q || norm(m.name).includes(q) || norm(m.category ?? "").includes(q) || norm(m.description ?? "").includes(q) || norm(m.restaurantName).includes(q))).slice(0, 30);
    },

    async updateFoodCart({ restaurantId, items }) {
      await wait();
      const r = RESTAURANTS.find((x) => x.id === restaurantId);
      if (!r) throw new Error("We couldn't find that restaurant");
      const valid = new Set(r.dishes.map((_, i) => dishId(r, i)));
      const lines = new Map<string, number>();
      for (const it of items) if (it.qty > 0 && valid.has(it.itemId)) lines.set(it.itemId, Math.min(it.qty, 20));
      carts.food.set(userKey, { restaurantId, lines }); // like Swiggy: one restaurant per cart, replaces the old one
      return buildCart(userKey);
    },

    async getFoodCart() { await wait(); return buildCart(userKey); },
    async flushFoodCart() { await wait(); carts.food.delete(userKey); },

    async fetchFoodCoupons() { await wait(); return COUPONS; },

    async trackFoodOrder({ orderId }): Promise<OrderTracking> {
      await wait();
      // Looping 40-minute demo timeline so tracking always shows movement.
      const elapsed = ((Date.now() / 60000) + hash(orderId)) % 40;
      const marks = [0, 4, 18, 32];
      const labels = ["Order confirmed", "Preparing your food", "Out for delivery", "Delivered"];
      const idx = marks.reduce((acc, m, i) => (elapsed >= m ? i : acc), 0);
      return {
        orderId, status: labels[idx], etaMins: idx === 3 ? 0 : Math.max(1, Math.round(32 - elapsed)),
        steps: labels.map((label, i) => ({ label, done: i <= idx })),
      };
    },

    async searchProducts({ query }) {
      await wait();
      const q = norm(query).trim();
      const out: InstamartProduct[] = [];
      PRODUCTS.forEach(([name, qty, mrp, offer, veg], i) => {
        if (q && !norm(name).includes(q) && !norm(qty).includes(q)) return;
        out.push({ productId: `p-${i}`, spinId: `spin-${i}`, skuId: `sku-${i}`, name, quantity: qty, mrpPaise: P(mrp), offerPricePaise: P(offer), imageUrl: null, isVeg: veg, inStock: i % 13 !== 12 });
      });
      return out;
    },

    async updateInstamartCart({ items }): Promise<InstamartCart> {
      await wait();
      const m = new Map<string, number>();
      for (const it of items) if (it.qty > 0 && /^spin-\d+$/.test(it.spinId)) m.set(it.spinId, Math.min(it.qty, 10));
      carts.im.set(userKey, m);
      const lines = [...m].flatMap(([spinId, qty]) => {
        const p = PRODUCTS[Number(spinId.slice(5))];
        return p ? [{ spinId, skuId: `sku-${spinId.slice(5)}`, name: `${p[0]} (${p[1]})`, qty, pricePaise: P(p[3]) }] : [];
      });
      return { lines, toPayPaise: lines.reduce((s, l) => s + l.pricePaise * l.qty, 0) };
    },

    async searchDineout({ query }) {
      await wait();
      const q = norm(query ?? "").trim();
      return DINEOUT.filter((d) => !q || norm(d.name).includes(q) || d.cuisines.some((c) => norm(c).includes(q)) || norm(d.area).includes(q))
        .map((d) => ({ id: d.id, name: d.name, cuisines: d.cuisines, rating: d.rating, area: d.area, costForTwoPaise: P(d.costForTwo), imageUrl: null, offer: d.offer }));
    },

    async getDineoutSlots({ restaurantId, date }): Promise<DineoutSlot[]> {
      await wait();
      return SLOT_TIMES.map((time, i) => {
        const h = hash(`${restaurantId}${date}${time}`);
        const available = h % 4 !== 0;
        return { id: `${restaurantId}-${date}-${i}`, time, available, offer: available && h % 3 === 0 ? "Free table booking" : null };
      });
    },

    async searchEvents({ query }): Promise<SceneEvent[]> {
      await wait();
      const q = norm(query ?? "").trim();
      return EVENTS.filter((e) => !q || norm(e.title).includes(q) || norm(e.category).includes(q) || norm(e.venue).includes(q))
        .map((e) => ({ id: e.id, title: e.title, venue: e.venue, dateLabel: eventDate(e.dayOffset, e.time), pricePaiseFrom: P(e.price), imageUrl: null, category: e.category }));
    },
  };
}
