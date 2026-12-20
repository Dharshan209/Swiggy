import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AlertCircle, CalendarDays, Wallet, Utensils } from "lucide-react";
import { requireProfile } from "@/lib/supabase/server";
import { dayLabel, rupees, todayIST, SLOT_INFO } from "@/lib/format";
import type { Credit, CustomOrderItem, DailyMenu, MealSlot, Subscription } from "@/lib/types";
import { Card, DietBadge, LinkButton } from "@/components/ui";
import { TodayCard } from "@/components/home/TodayCard";
import { SwiggyStrip } from "@/components/home/SwiggyStrip";

export const metadata: Metadata = { title: "Home — FlatMeals" };

export default async function HomePage() {
  const { supabase, profile } = await requireProfile();
  if (profile.role === "kitchen") redirect("/kitchen");

  const today = todayIST();
  const [{ data: subRow }, { data: credits }, { data: custom }] = await Promise.all([
    supabase.from("fm_subscriptions").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("fm_credits").select("*").eq("status", "available").order("expires_at"),
    supabase.from("fm_custom_order_items").select("*").gte("item_date", today).neq("status", "cancelled")
      .order("item_date").order("delivery_at").limit(4),
  ]);
  const sub = subRow as Subscription | null;

  let todaySlots: MealSlot[] = [];
  let menu: DailyMenu[] = [];
  let skipped = 0;
  if (sub) {
    const [slots, dishes, cancelled] = await Promise.all([
      supabase.from("fm_meal_slots").select("*").eq("subscription_id", sub.id).eq("slot_date", today).order("delivery_at"),
      supabase.from("fm_daily_menu").select("*").eq("menu_date", today).eq("diet", sub.diet),
      supabase.from("fm_meal_slots").select("id", { count: "exact", head: true }).eq("subscription_id", sub.id).eq("status", "cancelled"),
    ]);
    todaySlots = (slots.data ?? []) as MealSlot[];
    menu = (dishes.data ?? []) as DailyMenu[];
    skipped = cancelled.count ?? 0;
  }

  const creditList = (credits ?? []) as Credit[];
  const creditTotal = creditList.reduce((s, c) => s + c.amount_paise, 0);
  const nextExpiry = creditList[0]?.expires_at;
  const customItems = (custom ?? []) as CustomOrderItem[];
  const firstName = profile.full_name?.trim().split(/\s+/)[0];
  const needsProfile = !profile.full_name || !profile.flat_address;
  const daysLeft = sub ? Math.max(0, Math.round((Date.parse(sub.end_date) - Date.parse(today)) / 86400000) + 1) : 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{firstName ? `Hi, ${firstName} 👋` : "Welcome 👋"}</h1>
        <p className="text-muted">{dayLabel(today, { weekday: "long", day: "numeric", month: "long" })}</p>
      </header>

      {needsProfile && (
        <Link href="/profile" className="flex items-center gap-3 rounded-card border border-warn/30 bg-warn-soft p-4 text-warn">
          <AlertCircle className="size-5 shrink-0" aria-hidden />
          <span className="flex-1 text-sm font-semibold">Add your name and flat address so we know where to deliver.</span>
          <span className="text-sm font-bold underline">Complete profile</span>
        </Link>
      )}

      {sub ? (
        <section aria-label="Today's meals" className="space-y-3">
          <h2 className="text-lg font-bold">Today</h2>
          {todaySlots.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {todaySlots.map((s) => <TodayCard key={s.id} slot={s} dish={menu.find((m) => m.slot === s.slot) ?? null} />)}
            </div>
          ) : (
            <Card className="p-4 text-ink-2">
              No subscription meals today. Your plan starts on {dayLabel(sub.start_date)}.{" "}
              <Link href="/meals" className="font-semibold text-brand">View calendar</Link>
            </Card>
          )}
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-card bg-brand p-6 text-white shadow-card">
          <Image src="/mascot/chef.webp" alt="" width={140} height={140} className="absolute -bottom-3 -right-2 w-28 md:w-40" />
          <h2 className="max-w-[70%] text-xl font-extrabold md:text-2xl">Never think about lunch or dinner again</h2>
          <p className="mt-2 max-w-[70%] text-white/90">
            Veg {rupees(750000)} · Non-veg {rupees(850000)} a month — or build a custom plan.
          </p>
          <LinkButton href="/plans" variant="secondary" className="mt-4">Choose a plan</LinkButton>
        </section>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {sub && (
          <Card className="p-4">
            <div className="mb-2 flex items-center gap-2 font-bold"><Utensils className="size-5 text-brand" aria-hidden /> Active plan <DietBadge diet={sub.diet} className="ml-auto" /></div>
            <p className="text-2xl font-extrabold">{daysLeft} <span className="text-base font-semibold text-ink-2">days left</span></p>
            <p className="text-sm text-muted">{dayLabel(sub.start_date)} – {dayLabel(sub.end_date)} · {skipped} {skipped === 1 ? "meal" : "meals"} skipped</p>
            <Link href="/meals" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand">Manage meals →</Link>
          </Card>
        )}
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2 font-bold"><Wallet className="size-5 text-brand" aria-hidden /> Credit balance</div>
          <p className="text-2xl font-extrabold">{rupees(creditTotal)}</p>
          <p className="text-sm text-muted">
            {creditTotal > 0 && nextExpiry ? `Expires ${dayLabel(nextExpiry.slice(0, 10))}. Applied automatically to your next subscription.` : "Skip a meal and the value comes back here next month."}
          </p>
          <Link href="/credits" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand">View credits →</Link>
        </Card>
      </div>

      <section aria-label="Upcoming custom meals" className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-bold">Upcoming custom meals</h2>
          <Link href="/plans/custom" className="text-sm font-semibold text-brand">Build a plan</Link>
        </div>
        {customItems.length ? (
          <Card className="divide-y divide-line">
            {customItems.map((it) => (
              <Link key={it.id} href={`/track/custom/${it.id}`} className="flex min-h-14 items-center gap-3 p-3 hover:bg-canvas">
                <CalendarDays className="size-5 shrink-0 text-brand" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{it.item_name}</span>
                  <span className="block truncate text-sm text-muted">{dayLabel(it.item_date)} · {SLOT_INFO[it.slot].label} {SLOT_INFO[it.slot].time}{it.restaurant_name ? ` · ${it.restaurant_name}` : ""}</span>
                </span>
                <span className="text-sm font-semibold">{rupees(it.price_paise * it.qty)}</span>
              </Link>
            ))}
          </Card>
        ) : (
          <Card className="flex items-center gap-3 p-4">
            <Image src="/mascot/pizza.webp" alt="" width={48} height={48} />
            <p className="text-sm text-ink-2">No custom meals coming up. Craving something specific? Pick dishes for a day or a week.</p>
          </Card>
        )}
      </section>

      <SwiggyStrip />
    </div>
  );
}
