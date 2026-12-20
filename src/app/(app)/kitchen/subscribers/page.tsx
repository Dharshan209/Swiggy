import { PageHeader } from "@/components/ui";
import { requireKitchen } from "@/lib/supabase/server";
import { SubscribersTable, type SubscriberRow } from "@/components/kitchen/SubscribersTable";
import type { Credit, Profile, Subscription } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SubscribersPage() {
  const { supabase } = await requireKitchen();
  const [subsRes, profRes, credRes] = await Promise.all([
    supabase.from("fm_subscriptions").select("*").order("start_date", { ascending: false }),
    supabase.from("fm_profiles").select("id,email,full_name"),
    supabase.from("fm_credits").select("source_subscription_id,amount_paise,status"),
  ]);
  // Page through meal slots (API returns at most 1000 rows per request).
  const slots: { subscription_id: string; status: string; delivery_at: string }[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data } = await supabase.from("fm_meal_slots").select("subscription_id,status,delivery_at").order("id").range(from, from + 999);
    slots.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const error = subsRes.error ?? profRes.error ?? credRes.error;

  const now = new Date().getTime();
  const profiles = new Map(((profRes.data ?? []) as Pick<Profile, "id" | "email" | "full_name">[]).map((p) => [p.id, p]));
  const credits = new Map(((credRes.data ?? []) as Pick<Credit, "source_subscription_id" | "amount_paise" | "status">[]).map((c) => [c.source_subscription_id, c]));
  const counts = new Map<string, { delivered: number; cancelled: number }>();
  for (const s of slots) {
    const c = counts.get(s.subscription_id) ?? { delivered: 0, cancelled: 0 };
    if (s.status === "cancelled") c.cancelled++;
    else if (s.status === "delivered" || new Date(s.delivery_at).getTime() < now) c.delivered++;
    counts.set(s.subscription_id, c);
  }

  const rows: SubscriberRow[] = ((subsRes.data ?? []) as Subscription[]).map((s) => {
    const p = profiles.get(s.user_id);
    const cr = credits.get(s.id);
    const c = counts.get(s.id) ?? { delivered: 0, cancelled: 0 };
    return {
      id: s.id, name: p?.full_name || p?.email?.split("@")[0] || "Student", email: p?.email ?? "", diet: s.diet, start: s.start_date, end: s.end_date,
      status: s.status, delivered: c.delivered, cancelled: c.cancelled,
      creditEarned: cr?.amount_paise ?? 0, creditAvailable: cr?.status === "available" ? cr.amount_paise : 0,
    };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Subscribers" subtitle="Everyone on a monthly plan, with meals and credit so far" />
      {error && <p role="alert" className="mb-3 rounded-xl bg-nonveg-soft px-4 py-3 text-sm text-danger">Could not load subscribers: {error.message}</p>}
      <SubscribersTable rows={rows} />
    </div>
  );
}
