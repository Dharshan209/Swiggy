import { Card } from "@/components/ui";
import { cn, dayLabel } from "@/lib/format";

/** CSS-only bar chart: cancellations per day (past 14 + next 7 days). */
export function CancelBars({ days, today }: { days: { date: string; count: number }[]; today: string }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <Card className="p-4">
      <h2 className="font-bold">Cancellations per day</h2>
      <p className="text-xs text-muted">Last 14 days and next 7 days (lunch + dinner). Orange = today, pale = upcoming.</p>
      <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label={`Cancellations per day, highest ${max}`}>
        {days.map((d) => {
          const h = Math.round((d.count / max) * 100);
          return (
            <div key={d.date} className="group flex h-full min-w-0 flex-1 flex-col justify-end" title={`${dayLabel(d.date)}: ${d.count} cancelled`}>
              <span className="mb-1 text-center text-[10px] font-semibold tabular-nums text-ink-2">{d.count || ""}</span>
              <div className={cn("w-full rounded-t", d.date === today ? "bg-brand" : d.date > today ? "bg-brand/30" : "bg-ink-2/40")}
                style={{ height: `${Math.max(h, d.count ? 4 : 1)}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1">
        {days.map((d, i) => (
          <span key={d.date} className="min-w-0 flex-1 text-center text-[9px] text-muted">{i % 3 === 0 ? dayLabel(d.date, { day: "numeric", month: "short" }) : ""}</span>
        ))}
      </div>
    </Card>
  );
}
