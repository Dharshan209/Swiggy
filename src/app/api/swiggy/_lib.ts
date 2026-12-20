import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSwiggy, getDefaultAddressId, SwiggyAuthRequired, SwiggyError } from "@/lib/swiggy";
import type { SwiggyGateway } from "@/lib/swiggy/types";

export const bool = z.enum(["true", "false", "1", "0"]).optional().transform((v) => v === "true" || v === "1");

export function fail(error: string, status: number, code?: string) {
  return NextResponse.json(code ? { error, code } : { error }, { status, headers: { "Cache-Control": "no-store" } });
}
export const ok = (body: unknown) => NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> | Response {
  const r = schema.safeParse(input);
  return r.success ? r.data : fail(r.error.issues[0]?.message ?? "Invalid request", 400);
}
export const isResponse = (v: unknown): v is Response => v instanceof Response;

export async function signedIn(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub as string } : null;
    return !!user;
  } catch { return false; }
}

interface Ctx { swiggy: SwiggyGateway; addressId: () => Promise<string> }

/** Auth + error mapping wrapper shared by all data routes. */
export async function run(fn: (ctx: Ctx) => Promise<unknown>): Promise<Response> {
  if (!(await signedIn())) return fail("Please sign in to continue", 401);
  try {
    const swiggy = await getSwiggy();
    let cached: string | undefined;
    return ok(await fn({ swiggy, addressId: async () => (cached ??= await getDefaultAddressId(swiggy)) }));
  } catch (e) {
    if (e instanceof SwiggyAuthRequired) return fail("Connect your Swiggy account to continue", 401, "SWIGGY_AUTH_REQUIRED");
    if (e instanceof SwiggyError) return fail(e.message, e.status === 429 ? 429 : 502);
    return fail(e instanceof Error && e.message ? e.message : "Something went wrong with Swiggy", 500);
  }
}
