"use client";
import { useSyncExternalStore } from "react";
import { Clock } from "lucide-react";
import { timeLeft } from "@/lib/format";

function subscribe(cb: () => void) {
  const t = setInterval(cb, 15000);
  return () => clearInterval(t);
}
const snapshot = () => Math.floor(Date.now() / 15000) * 15000;
const serverSnapshot = () => 0;

/** Live "time left to skip" label. Updates every 15s. */
export function Countdown({ deadline, cutoffLabel }: { deadline: string; cutoffLabel: string }) {
  const now = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  if (!now) return <span className="text-sm text-muted">Skip by {cutoffLabel}</span>;
  const left = timeLeft(deadline, new Date(now));
  if (!left) return <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Clock className="size-4" aria-hidden /> Skip window closed — your meal is locked in</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-warn">
      <Clock className="size-4" aria-hidden /> {left} left to skip (by {cutoffLabel})
    </span>
  );
}
