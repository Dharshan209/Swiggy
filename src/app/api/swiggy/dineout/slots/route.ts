import type { NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, parse, run } from "../../_lib";

export const dynamic = "force-dynamic";
const schema = z.object({
  restaurantId: z.string().min(1, "restaurantId is required").max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
});

export async function GET(req: NextRequest) {
  const q = parse(schema, Object.fromEntries(req.nextUrl.searchParams));
  if (isResponse(q)) return q;
  return run(({ swiggy }) => swiggy.getDineoutSlots({ restaurantId: q.restaurantId, date: q.date }));
}
