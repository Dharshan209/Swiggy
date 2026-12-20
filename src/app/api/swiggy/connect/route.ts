import { NextResponse, type NextRequest } from "next/server";
import { swiggyMode } from "@/lib/swiggy";
import { buildAuthorizeUrl } from "@/lib/swiggy/oauth";
import { fail, signedIn } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await signedIn())) return fail("Please sign in to continue", 401);
  if (swiggyMode() === "mock") return NextResponse.redirect(new URL("/profile?swiggy=mock", req.nextUrl.origin));
  try {
    return NextResponse.redirect(await buildAuthorizeUrl());
  } catch {
    return NextResponse.redirect(new URL("/profile?swiggy=error", req.nextUrl.origin));
  }
}
