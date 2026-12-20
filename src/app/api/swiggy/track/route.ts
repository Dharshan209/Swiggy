import type { NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, parse, run } from "../_lib";

export const dynamic = "force-dynamic";
const schema = z.object({ orderId: z.string().min(1, "orderId is required").max(100) });

export async function GET(req: NextRequest) {
  const q = parse(schema, Object.fromEntries(req.nextUrl.searchParams));
  if (isResponse(q)) return q;
  return run(({ swiggy }) => swiggy.trackFoodOrder({ orderId: q.orderId }));
}
