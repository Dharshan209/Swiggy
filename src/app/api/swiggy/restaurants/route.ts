import type { NextRequest } from "next/server";
import { z } from "zod";
import { bool, isResponse, parse, run } from "../_lib";

export const dynamic = "force-dynamic";
const schema = z.object({ query: z.string().max(100).optional(), vegOnly: bool });

export async function GET(req: NextRequest) {
  const q = parse(schema, Object.fromEntries(req.nextUrl.searchParams));
  if (isResponse(q)) return q;
  return run(async ({ swiggy, addressId }) => swiggy.searchRestaurants({ addressId: await addressId(), query: q.query, vegOnly: q.vegOnly }));
}
