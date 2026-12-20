"use client";
// Orchestrates the "build your own meal plan" flow: setup → fill → review & pay → success.
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Button, Notice, PageHeader, Skeleton } from "@/components/ui";
import { PaymentSheet } from "@/components/payment/PaymentSheet";
import { cn, rupees } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { swiggyApi } from "@/lib/swiggy/client-api";
import type { SwiggyCart } from "@/lib/swiggy/types";
import type { Diet, Slot } from "@/lib/types";
import { DishPicker, type PickerTarget } from "./DishPicker";
import { PlanGrid } from "./PlanGrid";
import { ReviewStep } from "./ReviewStep";
import { SetupStep } from "./SetupStep";
import { SuccessStep, type Receipt } from "./SuccessStep";
import { SummaryBar, SummaryCard } from "./Summary";
import { activePicks, pickKey, toInputs, totalPaise, validate, type Step } from "./model";
import { useBuilderStore } from "./store";

const STEPS: { id: Exclude<Step, "done">; label: string }[] = [
  { id: "setup", label: "Plan" }, { id: "fill", label: "Dishes" }, { id: "review", label: "Review & pay" },
];

function StepDots({ step }: { step: Step }) {
  const idx = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="mb-5 flex items-center gap-2" aria-label="Progress">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex flex-1 items-center gap-2" aria-current={i === idx ? "step" : undefined}>
          <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold", i < idx ? "bg-veg text-white" : i === idx ? "bg-brand text-white" : "bg-line text-muted")}>
            {i < idx ? <Check className="size-4" aria-hidden /> : i + 1}
          </span>
          <span className={cn("text-sm font-semibold", i === idx ? "text-ink" : "text-muted")}>{s.label}</span>
          {i < STEPS.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

export function CustomBuilder({ profileDiet, initialType }: { profileDiet: Diet; initialType?: "day" | "week" }) {
  const [state, dispatch] = useBuilderStore(profileDiet, initialType);
  const { draft, step, ready } = state;
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const finish = useCallback(() => { setPayOpen(false); dispatch({ type: "setStep", step: "done" }); }, [dispatch]);

  // If the payment sheet doesn't close itself after success, move on anyway.
  useEffect(() => {
    if (!receipt || step === "done") return;
    const t = setTimeout(finish, 3500);
    return () => clearTimeout(t);
  }, [receipt, step, finish]);

  if (!ready) {
    return <div className="space-y-4" aria-busy="true"><Skeleton className="h-8 w-48" /><Skeleton className="h-96 w-full" /></div>;
  }

  const problem = validate(draft);
  const total = totalPaise(draft);

  async function pay(method: "upi" | "card") {
    const err = validate(draft);
    if (err) throw new Error(err);
    const picks = activePicks(draft);
    const items = toInputs(draft);
    const supabase = createClient();
    const { error } = await supabase.rpc("fm_create_custom_order", {
      p_plan_type: draft.planType, p_diet: draft.diet, p_items: items, p_method: method,
    });
    if (error) throw new Error(error.message);

    // Best effort: mirror the first day's dishes into the real Swiggy cart (never places an order).
    let cart: SwiggyCart | null = null;
    try {
      const firstDate = picks[0].date;
      const firstDay = picks.filter((p) => p.date === firstDate);
      const anchor = firstDay.find((p) => p.slot === "lunch") ?? firstDay[0];
      const merged = new Map<string, number>();
      for (const p of firstDay.filter((p) => p.dish.restaurantId === anchor.dish.restaurantId)) {
        merged.set(p.dish.itemId, (merged.get(p.dish.itemId) ?? 0) + p.dish.qty);
      }
      cart = await swiggyApi.updateCart(anchor.dish.restaurantId, [...merged].map(([itemId, qty]) => ({ itemId, qty })));
    } catch { /* ignore: the order is already saved */ }

    setReceipt({ planType: draft.planType, totalPaise: total, picks, cart });
  }

  const openPicker = (date: string, slot: Slot) => setPicker({ date, slot });
  const goReview = () => { if (!problem) dispatch({ type: "setStep", step: "review" }); };

  const title = step === "done" ? "All set" : "Build your meal plan";
  const subtitle = step === "setup" ? "Pick the days and meals, then choose dishes from Swiggy restaurants." : undefined;

  return (
    <div className="pb-24 md:pb-0">
      <PageHeader title={title} subtitle={subtitle} back={step === "setup" ? "/plans" : undefined} />
      {step !== "done" && <StepDots step={step} />}

      {step !== "setup" && step !== "done" && (
        <button type="button" onClick={() => dispatch({ type: "setStep", step: step === "review" ? "fill" : "setup" })}
          className="mb-3 flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" aria-hidden /> Back
        </button>
      )}

      {step === "setup" && <SetupStep draft={draft} dispatch={dispatch} onNext={() => dispatch({ type: "setStep", step: "fill" })} />}

      {(step === "fill" || step === "review") && (
        <div className="md:grid md:grid-cols-[1fr_320px] md:items-start md:gap-6">
          <div className="min-w-0 space-y-4">
            {draft.diet === "veg" && <Notice tone="ok">Veg mode: only vegetarian dishes can be added.</Notice>}
            {step === "fill" && <PlanGrid draft={draft} dispatch={dispatch} onOpen={openPicker} />}
            {step === "review" && <ReviewStep draft={draft} dispatch={dispatch} onEdit={openPicker} />}
            {problem && step === "review" && <Notice tone="warn" className="md:hidden">{problem}</Notice>}
          </div>
          <SummaryCard draft={draft} problem={step === "fill" && activePicks(draft).length === 0 ? null : problem}
            ctaLabel={step === "fill" ? "Review plan" : `Pay ${rupees(total)}`} ctaDisabled={!!problem}
            onCta={step === "fill" ? goReview : () => setPayOpen(true)} />
          <SummaryBar draft={draft} ctaLabel={step === "fill" ? "Review" : `Pay ${rupees(total)}`} ctaDisabled={!!problem}
            problem={problem} onCta={step === "fill" ? goReview : () => setPayOpen(true)} />
        </div>
      )}

      {step === "done" && receipt && (
        <SuccessStep receipt={receipt} onAnother={() => { setReceipt(null); dispatch({ type: "reset", diet: draft.diet }); }} />
      )}
      {step === "done" && !receipt && (
        <Button onClick={() => dispatch({ type: "reset", diet: draft.diet })}>Start a new plan</Button>
      )}

      <DishPicker target={picker} diet={draft.diet} isWeek={draft.planType === "week"}
        current={picker ? draft.picks[pickKey(picker.date, picker.slot)] : undefined}
        onClose={() => setPicker(null)}
        onSelect={(dish, scope) => { if (picker) dispatch({ type: "pick", date: picker.date, slot: picker.slot, dish, scope }); setPicker(null); }} />

      <PaymentSheet open={payOpen} amountPaise={total} title="Custom meal plan"
        lines={activePicks(draft).map((p) => ({ label: `${p.dish.name}${p.dish.qty > 1 ? ` × ${p.dish.qty}` : ""}`, valuePaise: p.dish.pricePaise * p.dish.qty }))}
        onClose={() => (receipt ? finish() : setPayOpen(false))} onPay={pay} />
    </div>
  );
}
