// Normalised shapes the app uses. The gateway converts raw Swiggy MCP structuredContent into these.
// All prices are in PAISE (integers). See docs/swiggy-mcp-notes.md for the raw MCP tool shapes.

export type SwiggyService = "food" | "instamart" | "dineout" | "scenes";

export interface SwiggyAddress { id: string; label: string; line: string; lat?: number; lng?: number }

export interface SwiggyRestaurant {
  id: string; name: string; cuisines: string[]; rating: number | null; deliveryMins: number | null;
  costForTwoPaise: number | null; imageUrl: string | null; isPureVeg: boolean; area: string | null;
}

export interface SwiggyMenuItem {
  id: string; restaurantId: string; restaurantName: string; name: string; description: string | null;
  pricePaise: number; isVeg: boolean; imageUrl: string | null; category: string | null; rating: number | null;
}

export interface SwiggyCartLine { itemId: string; name: string; qty: number; pricePaise: number; isVeg: boolean }
export interface SwiggyCart {
  restaurantId: string | null; restaurantName: string | null; lines: SwiggyCartLine[];
  itemTotalPaise: number; feesPaise: number; toPayPaise: number; billLines: { label: string; valuePaise: number }[];
}

export interface SwiggyCoupon { code: string; title: string; description: string | null }

export interface InstamartProduct {
  productId: string; spinId: string; skuId: string; name: string; quantity: string; mrpPaise: number;
  offerPricePaise: number; imageUrl: string | null; isVeg: boolean; inStock: boolean;
}
export interface InstamartCart { lines: { spinId: string; skuId: string; name: string; qty: number; pricePaise: number }[]; toPayPaise: number }

export interface DineoutRestaurant {
  id: string; name: string; cuisines: string[]; rating: number | null; area: string | null;
  costForTwoPaise: number | null; imageUrl: string | null; offer: string | null;
}
export interface DineoutSlot { id: string; time: string; available: boolean; offer: string | null }

export interface SceneEvent { id: string; title: string; venue: string | null; dateLabel: string | null; pricePaiseFrom: number | null; imageUrl: string | null; category: string | null }

export interface OrderTracking { orderId: string; status: string; etaMins: number | null; steps: { label: string; done: boolean }[] }

/** Everything the app may ask Swiggy for. Implemented by the live MCP client and by the mock. */
export interface SwiggyGateway {
  mode: "live" | "mock";
  // Food
  getAddresses(): Promise<SwiggyAddress[]>;
  searchRestaurants(q: { addressId: string; query?: string; vegOnly?: boolean }): Promise<SwiggyRestaurant[]>;
  getRestaurantMenu(q: { addressId: string; restaurantId: string; vegOnly?: boolean }): Promise<SwiggyMenuItem[]>;
  searchMenu(q: { addressId: string; query: string; vegOnly?: boolean }): Promise<SwiggyMenuItem[]>;
  updateFoodCart(q: { addressId: string; restaurantId: string; items: { itemId: string; qty: number }[] }): Promise<SwiggyCart>;
  getFoodCart(): Promise<SwiggyCart>;
  flushFoodCart(): Promise<void>;
  fetchFoodCoupons(q: { addressId: string; restaurantId?: string }): Promise<SwiggyCoupon[]>;
  trackFoodOrder(q: { orderId: string }): Promise<OrderTracking>;
  // Instamart
  searchProducts(q: { addressId: string; query: string }): Promise<InstamartProduct[]>;
  updateInstamartCart(q: { addressId: string; items: { spinId: string; skuId: string; qty: number }[] }): Promise<InstamartCart>;
  // Dineout
  searchDineout(q: { addressId: string; query?: string }): Promise<DineoutRestaurant[]>;
  getDineoutSlots(q: { restaurantId: string; date: string }): Promise<DineoutSlot[]>;
  // Scenes
  searchEvents(q: { query?: string; city?: string }): Promise<SceneEvent[]>;
}

export class SwiggyAuthRequired extends Error {
  constructor() { super("Connect your Swiggy account to continue"); this.name = "SwiggyAuthRequired"; }
}
