import { requireProfile } from "@/lib/supabase/server";
import { SubscribeFlow } from "@/components/subscription/SubscribeFlow";
import { addDays, todayIST } from "@/lib/format";
import type { Credit, DailyMenu, Diet, PlanPrice, Subscription } from "@/lib/types";

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ diet?: string }> }) {
  const { diet: dietParam } = await searchParams;
  const { supabase, profile } = await requireProfile();
  const today = todayIST();
  const [{ data: prices }, { data: credits }, { data: menu }, { data: active }] = await Promise.all([
    supabase.from("fm_plan_prices").select("*"),
    supabase.from("fm_credits").select("*").eq("user_id", profile.id).eq("status", "available").gt("expires_at", new Date().toISOString()),
    supabase.from("fm_daily_menu").select("*").gte("menu_date", addDays(today, 1)).lte("menu_date", addDays(today, 21)),
    supabase.from("fm_subscriptions").select("*").eq("user_id", profile.id).eq("status", "active").maybeSingle(),
  ]);
  const initialDiet: Diet = dietParam === "veg" || dietParam === "nonveg" ? dietParam : profile.diet_pref ?? "veg";
  return (
    <SubscribeFlow
      prices={(prices ?? []) as PlanPrice[]}
      credits={(credits ?? []) as Credit[]}
      menu={(menu ?? []) as DailyMenu[]}
      active={(active as Subscription | null) ?? null}
      initialDiet={initialDiet}
      today={today}
    />
  );
}
