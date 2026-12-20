import type { NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, parse, run } from "../../_lib";

export const dynamic = "force-dynamic";
const schema = z.object({ query: z.string().min(1, "query is required").max(100) });

export async function GET(req: NextRequest) {
  const q = parse(schema, Object.fromEntries(req.nextUrl.searchParams));
  if (isResponse(q)) return q;
  return run(async ({ swiggy, addressId }) => swiggy.searchProducts({ addressId: await addressId(), query: q.query }));
}
