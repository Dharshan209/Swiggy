import { requireProfile } from "@/lib/supabase/server";
import { PlansView } from "@/components/subscription/PlansView";
import type { PlanPrice, Subscription } from "@/lib/types";

export default async function PlansPage() {
  const { supabase, profile } = await requireProfile();
  const [{ data: prices }, { data: active }] = await Promise.all([
    supabase.from("fm_plan_prices").select("*"),
    supabase.from("fm_subscriptions").select("*").eq("user_id", profile.id).eq("status", "active").maybeSingle(),
  ]);
  return <PlansView prices={(prices ?? []) as PlanPrice[]} active={(active as Subscription | null) ?? null} initialDiet={profile.diet_pref ?? "veg"} />;
}
