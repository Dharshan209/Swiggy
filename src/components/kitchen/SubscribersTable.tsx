"use client";
import { useMemo, useState } from "react";
import { Card, DietBadge, EmptyState } from "@/components/ui";
import { cn, dayLabel, rupees } from "@/lib/format";
import type { Diet } from "@/lib/types";

export interface SubscriberRow {
  id: string; name: string; email: string; diet: Diet; start: string; end: string; status: "active" | "completed";
  delivered: number; cancelled: number; creditEarned: number; creditAvailable: number;
}

export function SubscribersTable({ rows }: { rows: SubscriberRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "completed">("all");
  const [diet, setDiet] = useState<"all" | Diet>("all");
  const [asc, setAsc] = useState(false);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) => (status === "all" || r.status === status) && (diet === "all" || r.diet === diet)
        && (!needle || r.name.toLowerCase().includes(needle) || r.email.toLowerCase().includes(needle)))
      .sort((a, b) => (asc ? 1 : -1) * a.start.localeCompare(b.start));
  }, [rows, q, status, diet, asc]);

  const seg = <T extends string>(val: T, set: (v: T) => void, opts: [T, string][], label: string) => (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-white p-0.5">
      {opts.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={val === v} onClick={() => set(v)}
          className={cn("h-9 rounded-full px-3 text-sm font-semibold", val === v ? "bg-brand text-white" : "text-ink-2")}>{l}</button>
      ))}
    </div>
  );
  const status_ = (s: string) => <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", s === "active" ? "bg-veg-soft text-veg" : "bg-canvas text-muted")}>{s === "active" ? "Active" : "Completed"}</span>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="sub-q">Search subscribers</label>
        <input id="sub-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email"
          className="h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-brand sm:w-72" />
        {seg(status, setStatus, [["all", "All"], ["active", "Active"], ["completed", "Completed"]], "Status filter")}
        {seg(diet, setDiet, [["all", "All"], ["veg", "Veg"], ["nonveg", "Non-veg"]], "Diet filter")}
        <button type="button" onClick={() => setAsc(!asc)} className="h-9 rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink-2">
          Start date {asc ? "↑ oldest first" : "↓ newest first"}
        </button>
      </div>
      <p className="text-xs text-muted">{shown.length} of {rows.length} subscriptions</p>
      {!shown.length ? <EmptyState title="No subscribers match" body="Try clearing the search or filters." /> : (
        <>
          <Card className="hidden max-h-[70vh] overflow-auto md:block">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_var(--color-line)]">
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  {["Student", "Diet", "Plan dates", "Status", "Delivered", "Cancelled", "Credit earned", "Credit available"].map((h) => <th key={h} className="whitespace-nowrap p-3 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-canvas/60">
                    <td className="p-3"><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.email}</p></td>
                    <td className="p-3"><DietBadge diet={r.diet} /></td>
                    <td className="whitespace-nowrap p-3">{dayLabel(r.start)} – {dayLabel(r.end)}</td>
                    <td className="p-3">{status_(r.status)}</td>
                    <td className="p-3 tabular-nums">{r.delivered}</td>
                    <td className="p-3 tabular-nums">{r.cancelled}</td>
                    <td className="p-3 tabular-nums">{rupees(r.creditEarned)}</td>
                    <td className="p-3 tabular-nums">{rupees(r.creditAvailable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <ul className="space-y-3 md:hidden">
            {shown.map((r) => (
              <li key={r.id}><Card className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="truncate text-xs text-muted">{r.email}</p></div>
                  <DietBadge diet={r.diet} />
                </div>
                <p className="mt-2 text-sm text-ink-2">{dayLabel(r.start)} – {dayLabel(r.end)} · {status_(r.status)}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-xs text-muted">Delivered</dt><dd className="font-semibold">{r.delivered}</dd></div>
                  <div><dt className="text-xs text-muted">Cancelled</dt><dd className="font-semibold">{r.cancelled}</dd></div>
                  <div><dt className="text-xs text-muted">Credit earned</dt><dd className="font-semibold">{rupees(r.creditEarned)}</dd></div>
                  <div><dt className="text-xs text-muted">Credit available</dt><dd className="font-semibold">{rupees(r.creditAvailable)}</dd></div>
                </dl>
              </Card></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
