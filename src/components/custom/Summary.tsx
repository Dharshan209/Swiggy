"use client";
import { Button, Card, Notice } from "@/components/ui";
import { rupees } from "@/lib/format";
import { SUB_PER_MEAL, activePicks, totalPaise, type Draft } from "./model";

function compare(draft: Draft, meals: number, total: number) {
  if (meals === 0) return null;
  const avg = Math.round(total / meals);
  const sub = SUB_PER_MEAL[draft.diet];
  const diff = Math.abs(avg - sub);
  const text = avg <= sub
    ? `${rupees(diff)} less per meal than the monthly plan`
    : `${rupees(diff)} more per meal than the monthly plan`;
  return { avg, sub, text, cheaper: avg <= sub };
}

interface Props { draft: Draft; ctaLabel: string; onCta: () => void; ctaDisabled?: boolean; ctaLoading?: boolean; problem?: string | null }

function Details({ draft }: { draft: Draft }) {
  const meals = activePicks(draft).length;
  const total = totalPaise(draft);
  const cmp = compare(draft, meals, total);
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Meals chosen</dt><dd className="font-semibold">{meals}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Average per meal</dt><dd className="font-semibold">{cmp ? rupees(cmp.avg) : "—"}</dd></div>
      {cmp && (
        <div className="rounded-xl bg-canvas p-3 text-ink-2">
          Monthly plan is {rupees(cmp.sub)} per meal. You&apos;re at {rupees(cmp.avg)}: <strong>{cmp.text}</strong>.
          {!cmp.cheaper && " If you eat in daily, the subscription may suit you better."}
        </div>
      )}
    </dl>
  );
}

/** Right column on desktop. */
export function SummaryCard({ draft, ctaLabel, onCta, ctaDisabled, ctaLoading, problem }: Props) {
  const total = totalPaise(draft);
  return (
    <Card className="sticky top-6 hidden space-y-4 p-5 md:block">
      <h2 className="font-bold">Your plan</h2>
      <div>
        <p className="text-3xl font-extrabold">{rupees(total)}</p>
        <p className="text-sm text-muted">Pay only for what you pick. No weekly discount, no extras.</p>
      </div>
      <Details draft={draft} />
      {problem && <Notice tone="warn">{problem}</Notice>}
      <Button size="lg" full onClick={onCta} disabled={ctaDisabled} loading={ctaLoading}>{ctaLabel}</Button>
    </Card>
  );
}

/** Sticky bar above the tab bar on phones. */
export function SummaryBar({ draft, ctaLabel, onCta, ctaDisabled, ctaLoading }: Props) {
  const meals = activePicks(draft).length;
  const total = totalPaise(draft);
  const cmp = compare(draft, meals, total);
  return (
    <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white px-4 py-3 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] md:hidden">
      <div className="mx-auto flex max-w-md items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-extrabold leading-tight">{rupees(total)} <span className="text-sm font-medium text-muted">· {meals} {meals === 1 ? "meal" : "meals"}</span></p>
          <p className="truncate text-xs text-muted">{cmp ? `${rupees(cmp.avg)}/meal · ${cmp.text}` : "Pay only for what you pick"}</p>
        </div>
        <Button size="lg" onClick={onCta} disabled={ctaDisabled} loading={ctaLoading} className="shrink-0">{ctaLabel}</Button>
      </div>
    </div>
  );
}
