import "server-only";
import type { SwiggyGateway } from "./types";
import { McpHttp, SwiggyError, type Obj } from "./mcp";
import {
  arr, emptyCart, mapAddress, mapCart, mapCoupons, mapDineoutRestaurant, mapDineoutSlots, mapEvents, mapInstamartCart,
  mapInstamartProducts, mapMenuCategories, mapMenuItem, mapRestaurant, mapTracking,
} from "./mappers";

// Default search centre for Dineout/Scenes (Electronic City, Bengaluru) because MCP addresses carry no lat/lng.
const DEFAULT_LAT = 12.8456, DEFAULT_LNG = 77.6603;

/**
 * Live gateway over the Swiggy MCP servers. NOT testable from the build sandbox (mcp.swiggy.com unreachable),
 * so every field is read defensively. Never calls place_food_order / checkout / book_table.
 */
export function createLiveGateway(token: string, getAddressId: () => Promise<string>): SwiggyGateway {
  const mcp = new McpHttp(token);
  const food = (name: string, args: Obj = {}) => mcp.call("food", name, args);

  return {
    mode: "live",

    async getAddresses() {
      return arr((await food("get_addresses")).addresses).map(mapAddress).filter((a) => a.id);
    },

    async searchRestaurants({ addressId, query }) {
      const d = await food("search_restaurants", { query: query?.trim() || "restaurants", addressId });
      return arr(d.restaurants).map(mapRestaurant).filter((r) => r.id);
    },

    async getRestaurantMenu({ addressId, restaurantId, vegOnly }) {
      const items = [] as ReturnType<typeof mapMenuCategories>;
      for (let page = 1; page <= 4; page++) {
        const d = await food("get_restaurant_menu", { restaurantId, addressId, page, pageSize: 8 });
        const rest = (d.restaurant ?? {}) as Obj;
        items.push(...mapMenuCategories(arr(d.categories), { restaurantId, restaurantName: typeof rest.name === "string" ? rest.name : "" }));
        if (d.hasMore !== true) break;
      }
      return vegOnly ? items.filter((i) => i.isVeg) : items;
    },

    async searchMenu({ addressId, query, vegOnly }) {
      const d = await food("search_menu", { query, addressId, ...(vegOnly ? { vegFilter: 1 } : {}) });
      const items = arr(d.items).map((i) => mapMenuItem(i)).filter((i) => i.id);
      return vegOnly ? items.filter((i) => i.isVeg) : items;
    },

    async updateFoodCart({ addressId, restaurantId, items }) {
      if (items.length === 0) { await food("flush_food_cart"); return emptyCart(); }
      await food("update_food_cart", {
        restaurantId, addressId,
        cartItems: items.map((i) => ({ menu_item_id: i.itemId, quantity: i.qty })),
      });
      // The tool renders no UI; always re-read the cart (notes §3.1).
      return mapCart(await food("get_food_cart", { addressId }));
    },

    async getFoodCart() {
      const d = await food("get_food_cart", { addressId: await getAddressId() });
      return mapCart(d);
    },

    async flushFoodCart() { await food("flush_food_cart"); },

    async fetchFoodCoupons({ addressId, restaurantId }) {
      let rid = restaurantId;
      if (!rid) rid = mapCart(await food("get_food_cart", { addressId })).restaurantId ?? undefined;
      if (!rid) return [];
      return mapCoupons(await food("fetch_food_coupons", { restaurantId: rid, addressId }));
    },

    async trackFoodOrder({ orderId }) {
      return mapTracking(await food("track_food_order", { orderId }), orderId);
    },

    async searchProducts({ addressId, query }) {
      return mapInstamartProducts(await mcp.call("im", "search_products", { query, addressId }));
    },

    async updateInstamartCart({ addressId, items }) {
      const d = await mcp.call("im", "update_cart", {
        selectedAddressId: addressId,
        items: items.map((i) => ({ spinId: i.spinId, skuId: i.skuId, quantity: i.qty })),
      });
      return mapInstamartCart(d);
    },

    async searchDineout({ query }) {
      const d = await mcp.call("dineout", "search_restaurants_dineout", { query: query?.trim() || "restaurant", latitude: DEFAULT_LAT, longitude: DEFAULT_LNG, limit: 12 });
      return arr(d.restaurants).map(mapDineoutRestaurant).filter((r) => r.id);
    },

    async getDineoutSlots({ restaurantId, date }) {
      const d = await mcp.call("dineout", "get_available_slots", { restaurantId, date, latitude: DEFAULT_LAT, longitude: DEFAULT_LNG });
      return mapDineoutSlots(d, date);
    },

    async searchEvents({ query }) {
      const q = query?.trim();
      if (q) return mapEvents(await mcp.call("scenes", "search_events", { query: q, latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }));
      try {
        const d = await mcp.call("scenes", "discover_events", { latitude: DEFAULT_LAT, longitude: DEFAULT_LNG });
        const e = mapEvents(d);
        if (e.length) return e;
      } catch (err) { if (!(err instanceof SwiggyError)) throw err; }
      return mapEvents(await mcp.call("scenes", "search_events", { query: "music", latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }));
    },
  };
}
