"use client";
import { useSyncExternalStore } from "react";
import { Check, ChefHat, Bike, PackageCheck, Store } from "lucide-react";
import { cn } from "@/lib/format";

const STEPS = [
  { label: "Preparing", before: 45, icon: ChefHat, note: "The kitchen is cooking your meal" },
  { label: "Picked up", before: 25, icon: Store, note: "A delivery partner has your order" },
  { label: "On the way", before: 20, icon: Bike, note: "Heading to your flat" },
  { label: "Delivered", before: 0, icon: PackageCheck, note: "Enjoy your meal!" },
] as const;

function subscribe(cb: () => void) {
  const t = setInterval(cb, 15000);
  return () => clearInterval(t);
}
const snapshot = () => Math.floor(Date.now() / 15000) * 15000;
const serverSnapshot = () => 0;

const fmt = (ms: number) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(ms);

/** Timeline computed from the delivery time and the current clock. */
export function Timeline({ deliveryAt }: { deliveryAt: string }) {
  const now = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const t = new Date(deliveryAt).getTime();
  const times = STEPS.map((s) => t - s.before * 60000);
  const current = now ? times.reduce((acc, ts, i) => (now >= ts ? i : acc), -1) : -1;
  const delivered = current === 3;
  const minsLeft = now ? Math.max(0, Math.ceil((t - now) / 60000)) : null;

  return (
    <div>
      <div className="mb-5 rounded-xl bg-brand-soft px-4 py-3">
        <p className="text-sm text-ink-2">{delivered ? "Delivered at" : "Expected at"}</p>
        <p className="text-xl font-extrabold">{fmt(t)}{!delivered && minsLeft != null && minsLeft <= 120 && <span className="ml-2 text-base font-semibold text-brand">· in {minsLeft} min</span>}</p>
        {current < 0 && now !== 0 && <p className="mt-1 text-sm text-ink-2">Cooking starts at {fmt(times[0])}.</p>}
      </div>
      <ol className="space-y-0">
        {STEPS.map(({ label, icon: Icon, note }, i) => {
          const done = i < current || (i === current && delivered);
          const active = i === current && !delivered;
          return (
            <li key={label} className="relative flex gap-4 pb-6 last:pb-0" aria-current={active ? "step" : undefined}>
              {i < STEPS.length - 1 && <span className={cn("absolute left-5 top-10 -ml-px h-[calc(100%-2.5rem)] w-0.5", i < current ? "bg-veg" : "bg-line")} aria-hidden />}
              <span className={cn("z-10 inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2",
                done ? "border-veg bg-veg text-white" : active ? "border-brand bg-brand text-white" : "border-line bg-white text-muted")}>
                {done ? <Check className="size-5" aria-hidden /> : <Icon className="size-5" aria-hidden />}
              </span>
              <div className="pt-1">
                <p className={cn("font-bold", !done && !active && "text-muted")}>{label}
                  <span className="ml-2 text-sm font-medium text-muted">{fmt(times[i])}</span>
                  {done && <span className="sr-only"> (done)</span>}{active && <span className="sr-only"> (current step)</span>}
                </p>
                {(active || done) && <p className="text-sm text-ink-2">{note}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
