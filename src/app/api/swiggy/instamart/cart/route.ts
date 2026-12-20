import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, isResponse, parse, run } from "../../_lib";

export const dynamic = "force-dynamic";
const body = z.object({
  items: z.array(z.object({
    spinId: z.string().min(1).max(100), skuId: z.string().min(1).max(100), qty: z.number().int().min(0).max(20),
  })).min(1, "Add at least one item").max(50),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  if (json === null) return fail("Invalid request body", 400);
  const b = parse(body, json);
  if (isResponse(b)) return b;
  return run(async ({ swiggy, addressId }) => swiggy.updateInstamartCart({ addressId: await addressId(), items: b.items }));
}
