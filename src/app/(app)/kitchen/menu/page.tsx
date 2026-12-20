import { PageHeader } from "@/components/ui";
import { MenuPlanner } from "@/components/kitchen/MenuPlanner";
import { addDays, todayIST } from "@/lib/format";
import { requireKitchen } from "@/lib/supabase/server";
import type { DailyMenu } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function KitchenMenuPage() {
  const { supabase } = await requireKitchen();
  const today = todayIST();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  // Include the previous 7 days so "Copy last week" has a source.
  const { data, error } = await supabase.from("fm_daily_menu").select("*").gte("menu_date", addDays(today, -7)).lte("menu_date", days[6]);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader back="/kitchen" title="Menu planner" subtitle="Set the subscription dish for every day, meal and diet" />
      {error && <p role="alert" className="mb-3 rounded-xl bg-nonveg-soft px-4 py-3 text-sm text-danger">Could not load the menu: {error.message}</p>}
      <MenuPlanner days={days} menu={(data ?? []) as DailyMenu[]} today={today} />
    </div>
  );
}
