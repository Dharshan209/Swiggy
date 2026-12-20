import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { Profile } from "@/lib/types";

/** Supabase client for Server Components, Route Handlers and Server Actions (acts as the signed-in user). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: cookies are refreshed by proxy.ts instead.
          }
        },
      },
    },
  );
}

/** Loads the signed-in user's profile once per request (layout + page share it via React cache). */
const loadProfile = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims(); // local JWT check, no extra network call
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) return { supabase, profile: null };
  const { data: profile } = await supabase.from("fm_profiles").select("*").eq("id", userId).single();
  return { supabase, profile: (profile as Profile | null) ?? null };
});

/** Returns the signed-in user's profile, or redirects to /login. */
export async function requireProfile(): Promise<{ supabase: Awaited<ReturnType<typeof createClient>>; profile: Profile }> {
  const { supabase, profile } = await loadProfile();
  if (!profile) redirect("/login");
  return { supabase, profile };
}

/** Same as requireProfile, but only lets kitchen accounts through. */
export async function requireKitchen() {
  const res = await requireProfile();
  if (res.profile.role !== "kitchen") redirect("/home");
  return res;
}
