import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { requireProfile } from "@/lib/supabase/server";
import { dayLabel, dateTimeIST, rupees, SLOT_INFO, todayIST } from "@/lib/format";
import type { CustomOrderItem, DailyMenu, MealSlot, Slot, Subscription } from "@/lib/types";
import { Card, DietBadge, LinkButton, PageHeader, PoweredBy, VegMark } from "@/components/ui";
import { Timeline } from "@/components/track/Timeline";

export const metadata: Metadata = { title: "Track meal — FlatMeals" };

interface Meal {
  date: string; slot: Slot; deliveryAt: string; status: "scheduled" | "cancelled" | "delivered";
  dish: string; subtitle: string | null; imageUrl: string | null; isVeg: boolean | null; priceLabel: string | null;
}

export default async function TrackPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (kind !== "sub" && kind !== "custom") notFound();
  const { supabase, profile } = await requireProfile();
  let meal: Meal | null = null;

  if (kind === "sub") {
    const { data } = await supabase.from("fm_meal_slots").select("*").eq("id", id).maybeSingle();
    const slot = data as MealSlot | null;
    if (slot) {
      const { data: sub } = await supabase.from("fm_subscriptions").select("*").eq("id", slot.subscription_id).maybeSingle();
      const diet = (sub as Subscription | null)?.diet;
      let dish: DailyMenu | null = null;
      if (diet) {
        const { data: d } = await supabase.from("fm_daily_menu").select("*")
          .eq("menu_date", slot.slot_date).eq("slot", slot.slot).eq("diet", diet).limit(1).maybeSingle();
        dish = d as DailyMenu | null;
      }
      meal = {
        date: slot.slot_date, slot: slot.slot, deliveryAt: slot.delivery_at, status: slot.status,
        dish: dish?.dish_name ?? "Dish to be announced", subtitle: dish?.restaurant_name ?? null, imageUrl: dish?.image_url ?? null,
        isVeg: diet ? diet === "veg" : null, priceLabel: null,
      };
    }
  } else {
    const { data } = await supabase.from("fm_custom_order_items").select("*").eq("id", id).maybeSingle();
    const it = data as CustomOrderItem | null;
    if (it) {
      meal = {
        date: it.item_date, slot: it.slot, deliveryAt: it.delivery_at, status: it.status, dish: it.item_name,
        subtitle: it.restaurant_name, imageUrl: it.image_url, isVeg: it.is_veg, priceLabel: rupees(it.price_paise * it.qty),
      };
    }
  }
  if (!meal) notFound();

  const info = SLOT_INFO[meal.slot];
  // TODO: when a meal has a real Swiggy order id, load swiggyApi.track(orderId) client-side and show its steps/ETA.
  // None exist in this prototype, so the timeline below is computed from delivery_at.
  const isFuture = meal.date > todayIST();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Track your meal" subtitle={`${info.label} · ${dayLabel(meal.date)} · ${info.time}`} back="/home" />
      <Card className="mb-4 flex items-center gap-4 p-4">
        {meal.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={meal.imageUrl} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
        ) : (
          <Image src="/mascot/ramen.webp" alt="" width={80} height={80} className="size-20 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-lg font-bold">{meal.isVeg != null && <VegMark veg={meal.isVeg} />}{meal.dish}</p>
          {meal.subtitle && <p className="text-sm text-muted">{meal.subtitle}</p>}
          {meal.priceLabel && <p className="text-sm font-semibold">{meal.priceLabel}</p>}
          {kind === "sub" && meal.isVeg != null && <DietBadge diet={meal.isVeg ? "veg" : "nonveg"} className="mt-1" />}
        </div>
      </Card>

      {meal.status === "cancelled" ? (
        <Card className="flex flex-col items-center p-8 text-center">
          <Image src="/mascot/teacup.webp" alt="" width={80} height={80} />
          <p className="mt-3 text-lg font-bold">You skipped this meal</p>
          <p className="mt-1 text-ink-2">Nothing will be delivered. The value will come back as credit next month.</p>
          <LinkButton href="/meals" variant="secondary" className="mt-4">Back to my meals</LinkButton>
        </Card>
      ) : (
        <Card className="p-5">
          {isFuture && <p className="mb-4 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-2">This meal is on {dayLabel(meal.date)} — tracking starts about 45 minutes before delivery ({dateTimeIST(meal.deliveryAt)}).</p>}
          <Timeline deliveryAt={meal.deliveryAt} />
          <div className="mt-6 flex items-start gap-3 border-t border-line pt-4">
            <MapPin className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="text-sm font-semibold">Delivering to</p>
              <p className="whitespace-pre-line text-ink-2">{profile.flat_address ?? "No address saved yet — add it in your profile."}</p>
            </div>
          </div>
          <PoweredBy service="food" className="mt-4" />
          <p className="mt-1 text-xs text-muted">Delivered by Swiggy partners. Timeline is estimated from the scheduled delivery time.</p>
        </Card>
      )}
    </div>
  );
}
