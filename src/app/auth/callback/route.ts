import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "../safe-next";

// Magic-link landing: exchanges the code (PKCE) or token_hash for a session, then redirects.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let failure: string | null = "That sign-in link is invalid or has expired. Please request a new one.";
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failure = error ? error.message : null;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failure = error ? error.message : null;
  } else if (searchParams.get("error_description")) {
    failure = searchParams.get("error_description");
  }

  if (failure) {
    const url = new URL("/login", origin);
    url.searchParams.set("error", failure);
    if (next !== "/home") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.redirect(new URL(next, origin));
}
