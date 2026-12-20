"use client";
// Demo payment sheet: bottom sheet on phones, centred modal on desktop. Nothing is charged.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CreditCard, Smartphone, X } from "lucide-react";
import { Button, Notice } from "@/components/ui";
import { cn, rupees } from "@/lib/format";

type Method = "upi" | "card";
type Phase = "form" | "processing" | "success";

export interface PaymentSheetProps {
  open: boolean;
  amountPaise: number;
  title: string;
  lines?: { label: string; valuePaise: number }[];
  onClose(): void;
  onPay(method: Method): Promise<void>;
}

const APPS = ["GPay", "PhonePe", "Paytm"];
const inputCls = "h-12 w-full rounded-xl border border-line bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-brand";

function maskCard(v: string) { return v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim(); }
function maskExpiry(v: string) { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; }

export function PaymentSheet(props: PaymentSheetProps) {
  // Remount the inner sheet each time it opens so state resets cleanly.
  if (!props.open) return null;
  return <SheetBody {...props} />;
}

function SheetBody({ amountPaise, title, lines, onClose, onPay }: PaymentSheetProps) {
  const [method, setMethod] = useState<Method>("upi");
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState<string | null>(null);
  const [upi, setUpi] = useState("student@okaxis");
  const [app, setApp] = useState("GPay");
  const [card, setCard] = useState("4111 1111 1111 1111");
  const [expiry, setExpiry] = useState("12/30");
  const [cvv, setCvv] = useState("123");
  const [name, setName] = useState("DEMO STUDENT");
  const ref = useRef<HTMLDivElement>(null);
  const busy = phase === "processing";

  const close = useCallback(() => { if (!busy) onClose(); }, [busy, onClose]);

  // focus trap + Esc + scroll lock
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab" || !ref.current) return;
      const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; prev?.focus?.(); };
  }, [close]);

  async function pay() {
    setError(null);
    setPhase("processing");
    await new Promise((r) => setTimeout(r, 1200));
    try {
      await onPay(method);
      setPhase("success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment could not be completed. Please try again.");
      setPhase("form");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="absolute inset-0 bg-ink/50" onClick={close} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="pay-title" tabIndex={-1}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-pop outline-none md:max-w-md md:rounded-3xl">
        {phase === "success" ? (
          <div className="flex flex-col items-center py-8 text-center">
            <span className="flex size-20 animate-[pop_0.4s_ease-out] items-center justify-center rounded-full bg-veg text-white">
              <Check className="size-10" strokeWidth={3} aria-hidden />
            </span>
            <h2 id="pay-title" className="mt-4 text-xl font-bold">Payment successful</h2>
            <p className="mt-1 text-sm text-muted">{rupees(amountPaise)} · {title} (demo)</p>
            <Button className="mt-6" onClick={onClose}>Continue</Button>
            <style>{`@keyframes pop{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}`}</style>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pay-title" className="text-lg font-bold">{title}</h2>
                <p className="mt-0.5 text-3xl font-extrabold tracking-tight">{rupees(amountPaise)}</p>
              </div>
              <button type="button" onClick={close} disabled={busy} aria-label="Close payment"
                className="inline-flex size-10 items-center justify-center rounded-full hover:bg-canvas disabled:opacity-40"><X className="size-5" /></button>
            </div>

            {lines && lines.length > 0 && (
              <dl className="mt-3 space-y-1 rounded-xl bg-canvas p-3 text-sm">
                {lines.map((l) => (
                  <div key={l.label} className="flex justify-between gap-3">
                    <dt className="text-ink-2">{l.label}</dt>
                    <dd className={cn("font-semibold", l.valuePaise < 0 && "text-veg")}>{l.valuePaise < 0 ? "−" + rupees(-l.valuePaise) : rupees(l.valuePaise)}</dd>
                  </div>
                ))}
              </dl>
            )}

            <Notice tone="warn" className="mt-3 font-semibold">Demo payment — no money is charged</Notice>

            <div role="tablist" aria-label="Payment method" className="mt-4 grid grid-cols-2 gap-2">
              {([["upi", "UPI", Smartphone], ["card", "Card", CreditCard]] as const).map(([m, label, Icon]) => (
                <button key={m} type="button" role="tab" aria-selected={method === m} disabled={busy} onClick={() => setMethod(m)}
                  className={cn("flex h-12 items-center justify-center gap-2 rounded-xl border text-[15px] font-semibold",
                    method === m ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2 hover:bg-canvas")}>
                  <Icon className="size-4" aria-hidden /> {label}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3" role="tabpanel">
              {method === "upi" ? (
                <>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="UPI app">
                    {APPS.map((a) => (
                      <button key={a} type="button" role="radio" aria-checked={app === a} disabled={busy} onClick={() => setApp(a)}
                        className={cn("h-10 rounded-full border px-4 text-sm font-semibold", app === a ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2")}>{a}</button>
                    ))}
                  </div>
                  <label className="block text-sm font-semibold">UPI ID (demo)
                    <input className={cn(inputCls, "mt-1 font-normal")} value={upi} onChange={(e) => setUpi(e.target.value)} disabled={busy} inputMode="email" autoComplete="off" />
                  </label>
                </>
              ) : (
                <>
                  <label className="block text-sm font-semibold">Card number (demo test card)
                    <input className={cn(inputCls, "mt-1 font-normal tracking-wider")} value={card} onChange={(e) => setCard(maskCard(e.target.value))} disabled={busy} inputMode="numeric" autoComplete="off" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-sm font-semibold">Expiry
                      <input className={cn(inputCls, "mt-1 font-normal")} value={expiry} onChange={(e) => setExpiry(maskExpiry(e.target.value))} placeholder="MM/YY" disabled={busy} inputMode="numeric" autoComplete="off" />
                    </label>
                    <label className="block text-sm font-semibold">CVV
                      <input className={cn(inputCls, "mt-1 font-normal")} value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 3))} disabled={busy} inputMode="numeric" type="password" autoComplete="off" />
                    </label>
                  </div>
                  <label className="block text-sm font-semibold">Name on card
                    <input className={cn(inputCls, "mt-1 font-normal")} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} autoComplete="off" />
                  </label>
                </>
              )}
            </div>

            {error && <Notice tone="error" className="mt-4">{error}</Notice>}

            <Button full size="lg" className="mt-5" loading={busy} onClick={pay}>
              {busy ? "Processing…" : error ? `Retry · Pay ${rupees(amountPaise)}` : `Pay ${rupees(amountPaise)}`}
            </Button>
            <p className="mt-2 text-center text-xs text-muted">This is a prototype. Nothing is charged.</p>
          </>
        )}
      </div>
    </div>
  );
}
