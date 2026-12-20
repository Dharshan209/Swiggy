import type { Slot } from "./types";

export const TZ = "Asia/Kolkata";

/** Fixed delivery times (IST). Must match public.fm_slot_time in the database. */
export const SLOT_INFO: Record<Slot, { label: string; time: string; cutoff: string; hour: number; minute: number }> = {
  lunch: { label: "Lunch", time: "1:00 PM", cutoff: "11:00 AM", hour: 13, minute: 0 },
  dinner: { label: "Dinner", time: "8:30 PM", cutoff: "6:30 PM", hour: 20, minute: 30 },
};

export const CANCEL_WINDOW_HOURS = 2;
export const CREDIT_EXPIRY_DAYS = 15;

/** ₹ formatting from paise. Shows paise only when not a whole rupee (e.g. ₹141.67). */
export function rupees(paise: number, opts: { alwaysDecimals?: boolean } = {}): string {
  const r = paise / 100;
  const whole = Number.isInteger(r) && !opts.alwaysDecimals;
  return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
}

/** Today's date in India as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Mon, 21 Dec" for a YYYY-MM-DD date. */
export function dayLabel(isoDate: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }): string {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(isoDate + "T00:00:00Z"));
}

/** "21 Dec, 11:00 AM" for a timestamp, in IST. */
export function dateTimeIST(ts: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(ts));
}

/** Human countdown like "2h 15m" until a timestamp; null if passed. */
export function timeLeft(ts: string | Date, now = new Date()): string | null {
  const ms = new Date(ts).getTime() - now.getTime();
  if (ms <= 0) return null;
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
