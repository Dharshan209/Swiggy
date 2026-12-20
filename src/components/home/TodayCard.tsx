import Link from "next/link";
import Image from "next/image";
import { Card, DietBadge } from "@/components/ui";
import { SLOT_INFO } from "@/lib/format";
import type { DailyMenu, MealSlot } from "@/lib/types";
import { Countdown } from "./Countdown";

const STATUS = {
  scheduled: { text: "Scheduled", cls: "bg-brand-soft text-brand" },
  cancelled: { text: "Skipped", cls: "bg-canvas text-muted" },
  delivered: { text: "Delivered", cls: "bg-veg-soft text-veg" },
} as const;

export function TodayCard({ slot, dish }: { slot: MealSlot; dish: DailyMenu | null }) {
  const info = SLOT_INFO[slot.slot];
  const st = STATUS[slot.status];
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-center justify-between">
        <p className="font-bold">{info.label} <span className="font-medium text-muted">· {info.time}</span></p>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`}>{st.text}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        {dish?.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dish.image_url} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
        ) : (
          <Image src={slot.slot === "lunch" ? "/mascot/ramen.webp" : "/mascot/bbq.webp"} alt="" width={64} height={64} className="size-16 shrink-0" />
        )}
        <div className="min-w-0">
          {dish ? (
            <>
              <p className={`font-semibold ${slot.status === "cancelled" ? "line-through text-muted" : ""}`}>{dish.dish_name}</p>
              {dish.restaurant_name && <p className="truncate text-sm text-muted">{dish.restaurant_name}</p>}
              <DietBadge diet={dish.diet} className="mt-1" />
            </>
          ) : (
            <p className="text-ink-2">Today&apos;s dish hasn&apos;t been announced yet.</p>
          )}
        </div>
      </div>
      <div className="mt-3 min-h-6">
        {slot.status === "scheduled" && <Countdown deadline={slot.cancel_deadline} cutoffLabel={info.cutoff} />}
        {slot.status === "cancelled" && <p className="text-sm text-muted">You skipped this meal — it&apos;ll count towards next month&apos;s credit.</p>}
      </div>
      <div className="mt-3 flex gap-2 text-sm font-semibold">
        <Link href="/meals" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-line hover:bg-canvas">
          {slot.status === "scheduled" ? "Skip / manage" : "My meals"}
        </Link>
        {slot.status !== "cancelled" && (
          <Link href={`/track/sub/${slot.id}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-brand-soft text-brand hover:bg-brand/20">
            Track
          </Link>
        )}
      </div>
    </Card>
  );
}
