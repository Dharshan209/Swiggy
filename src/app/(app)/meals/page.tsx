import Image from "next/image";
import { requireProfile } from "@/lib/supabase/server";
import { MealsView } from "@/components/meals/MealsView";
import { EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { addDays, todayIST } from "@/lib/format";
import type { CustomOrderItem, DailyMenu, MealSlot, Subscription } from "@/lib/types";

export default async function MealsPage() {
  const { supabase, profile } = await requireProfile();
  const today = todayIST();
  const { data: subs } = await supabase.from("fm_subscriptions").select("*").eq("user_id", profile.id)
    .order("status", { ascending: true }).order("start_date", { ascending: false }).limit(1);
  const sub = (subs?.[0] as Subscription | undefined) ?? null;

  const [{ data: custom }, slotsRes, menuRes] = await Promise.all([
    supabase.from("fm_custom_order_items").select("*").eq("user_id", profile.id).gte("item_date", today).lte("item_date", addDays(today, 7))
      .neq("status", "cancelled").order("item_date").order("slot"),
    sub ? supabase.from("fm_meal_slots").select("*").eq("subscription_id", sub.id).order("slot_date").order("slot") : Promise.resolve({ data: [] }),
    sub ? supabase.from("fm_daily_menu").select("*").eq("diet", sub.diet).gte("menu_date", sub.start_date).lte("menu_date", sub.end_date) : Promise.resolve({ data: [] }),
  ]);
  const customItems = (custom ?? []) as CustomOrderItem[];

  if (!sub && customItems.length === 0) {
    return (
      <div>
        <PageHeader title="My meals" />
        <div className="flex flex-col items-center py-6 text-center">
          <Image src="/mascot/teacup.webp" alt="" width={140} height={140} className="size-36 object-contain" />
          <EmptyState title="No meal plan yet" body="Pick a monthly subscription or build your own meals to see them here."
            action={<LinkButton href="/plans">Explore plans</LinkButton>} />
        </div>
      </div>
    );
  }

  return <MealsView sub={sub} slots={(slotsRes.data ?? []) as MealSlot[]} menu={(menuRes.data ?? []) as DailyMenu[]} customItems={customItems} today={today} />;
}
