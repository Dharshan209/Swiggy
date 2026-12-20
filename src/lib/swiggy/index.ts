import "server-only";
import { randomUUID } from "node:crypto";
import type { SwiggyGateway } from "./types";
import { SwiggyAuthRequired } from "./types";
import { COOKIE, readPlain, writePlain } from "./cookies";
import { createMockGateway, MOCK_ADDRESS_ID } from "./mock";
import { createLiveGateway } from "./live";
import { getAccessToken, hasTokens } from "./oauth";

export { SwiggyAuthRequired } from "./types";
export { SwiggyError } from "./mcp";

export type SwiggyMode = "mock" | "live";
export const swiggyMode = (): SwiggyMode => (process.env.SWIGGY_MCP_MODE === "live" ? "live" : "mock");

const MONTH = 30 * 86400;

/** Resolves the default delivery address id (live: first from get_addresses, cached in cookie swg_addr). */
async function resolveAddressId(g: SwiggyGateway): Promise<string> {
  if (g.mode === "mock") return MOCK_ADDRESS_ID;
  const cached = await readPlain(COOKIE.addr);
  if (cached) return cached;
  const first = (await g.getAddresses())[0];
  if (!first) throw new Error("Add a delivery address in the Swiggy app first, then try again.");
  await writePlain(COOKIE.addr, first.id, MONTH);
  return first.id;
}

export async function getSwiggy(): Promise<SwiggyGateway> {
  if (swiggyMode() === "mock") {
    let id = await readPlain(COOKIE.mock);
    if (!id) { id = randomUUID(); await writePlain(COOKIE.mock, id, MONTH); }
    return createMockGateway(id);
  }
  const token = await getAccessToken();
  if (!token) throw new SwiggyAuthRequired();
  // Late-bound so getFoodCart can resolve the address with the gateway itself.
  const holder: { g?: SwiggyGateway } = {};
  holder.g = createLiveGateway(token, () => resolveAddressId(holder.g!));
  return holder.g;
}

/** The default addressId for the current user (throws SwiggyAuthRequired in live mode when not connected). */
export async function getDefaultAddressId(gateway?: SwiggyGateway): Promise<string> {
  return resolveAddressId(gateway ?? (await getSwiggy()));
}

export async function getSwiggyStatus(): Promise<{ mode: SwiggyMode; connected: boolean; addressId: string | null }> {
  if (swiggyMode() === "mock") return { mode: "mock", connected: true, addressId: MOCK_ADDRESS_ID };
  const connected = await hasTokens();
  return { mode: "live", connected, addressId: connected ? ((await readPlain(COOKIE.addr)) ?? null) : null };
}
