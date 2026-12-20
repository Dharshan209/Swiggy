import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, isResponse, parse, run } from "../_lib";

export const dynamic = "force-dynamic";
const body = z.object({
  restaurantId: z.string().min(1).max(100),
  items: z.array(z.object({ itemId: z.string().min(1).max(100), qty: z.number().int().min(0).max(20) })).max(50),
});

export const GET = () => run(({ swiggy }) => swiggy.getFoodCart());

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  if (json === null) return fail("Invalid request body", 400);
  const b = parse(body, json);
  if (isResponse(b)) return b;
  return run(async ({ swiggy, addressId }) => swiggy.updateFoodCart({ addressId: await addressId(), restaurantId: b.restaurantId, items: b.items }));
}

export const DELETE = () => run(async ({ swiggy }) => { await swiggy.flushFoodCart(); return { ok: true }; });
