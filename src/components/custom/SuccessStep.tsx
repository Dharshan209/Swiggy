"use client";
import Image from "next/image";
import { Button, Card, LinkButton, PoweredBy, VegMark } from "@/components/ui";
import { SLOT_INFO, dayLabel, rupees } from "@/lib/format";
import type { SwiggyCart } from "@/lib/swiggy/types";
import { lineTotal, type Cell, type PickedDish } from "./model";

export interface Receipt {
  planType: "day" | "week"; totalPaise: number; picks: Array<Cell & { dish: PickedDish }>; cart: SwiggyCart | null;
}

export function SuccessStep({ receipt, onAnother }: { receipt: Receipt; onAnother: () => void }) {
  const dates = [...new Set(receipt.picks.map((p) => p.date))];
  return (
    <div className="mx-auto max-w-xl space-y-5 text-center">
      <Image src="/mascot/chef.webp" alt="" width={140} height={140} className="mx-auto" priority />
      <div>
        <h2 className="text-2xl font-extrabold">Your meal plan is booked!</h2>
        <p className="mt-1 text-ink-2">{receipt.picks.length} {receipt.picks.length === 1 ? "meal" : "meals"} · {rupees(receipt.totalPaise)} paid (demo payment)</p>
      </div>
      <Card className="space-y-3 p-4 text-left">
        {dates.map((date) => (
          <div key={date}>
            <p className="font-bold">{dayLabel(date, { weekday: "long", day: "numeric", month: "short" })}</p>
            <ul className="mt-1 space-y-1 text-sm">
              {receipt.picks.filter((p) => p.date === date).map(({ key, slot, dish }) => (
                <li key={key} className="flex items-start justify-between gap-3">
                  <span className="flex items-start gap-2"><VegMark veg={dish.isVeg} className="mt-0.5" /><span>{SLOT_INFO[slot].label} {SLOT_INFO[slot].time} — {dish.name}{dish.qty > 1 && ` × ${dish.qty}`}</span></span>
                  <span className="font-semibold">{rupees(lineTotal(dish))}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Card>
      {receipt.cart && receipt.cart.lines.length > 0 && (
        <Card className="space-y-2 p-4 text-left">
          <h3 className="font-bold">Swiggy cart preview</h3>
          <p className="text-sm text-muted">First day&apos;s dishes from {receipt.cart.restaurantName ?? "the restaurant"}, added to your Swiggy cart for reference. No Swiggy order was placed.</p>
          <ul className="text-sm">
            {receipt.cart.billLines.map((l) => (
              <li key={l.label} className="flex justify-between py-0.5"><span className="text-ink-2">{l.label}</span><span>{rupees(l.valuePaise)}</span></li>
            ))}
            <li className="flex justify-between border-t border-line pt-1 font-bold"><span>To pay on Swiggy</span><span>{rupees(receipt.cart.toPayPaise)}</span></li>
          </ul>
          <PoweredBy service="food" />
        </Card>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <LinkButton href="/meals" size="lg">See my meals</LinkButton>
        <Button variant="secondary" size="lg" onClick={onAnother}>Build another plan</Button>
      </div>
    </div>
  );
}
