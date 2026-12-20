import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode } from "@/lib/swiggy/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const to = (flag: string) => NextResponse.redirect(new URL(`/profile?swiggy=${flag}`, req.nextUrl.origin));
  const p = req.nextUrl.searchParams;
  const code = p.get("code"), state = p.get("state");
  if (p.get("error") || !code || !state) return to("error");
  try {
    await exchangeCode(code, state);
    return to("connected");
  } catch {
    return to("error");
  }
}
