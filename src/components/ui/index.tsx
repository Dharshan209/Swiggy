// Shared UI primitives. Keep screens consistent: use these before writing new one-off styles.
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/format";
import type { Diet } from "@/lib/types";
import type { SwiggyService } from "@/lib/swiggy/types";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
type BtnSize = "sm" | "md" | "lg";
const btnBase = "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const btnVariant: Record<BtnVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark shadow-sm",
  secondary: "bg-white text-ink border border-line hover:bg-canvas",
  ghost: "text-brand hover:bg-brand-soft",
  danger: "bg-white text-danger border border-danger/30 hover:bg-nonveg-soft",
};
const btnSize: Record<BtnSize, string> = { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-[15px]", lg: "h-13 px-5 text-base min-h-[52px]" };

export function buttonClass(variant: BtnVariant = "primary", size: BtnSize = "md", full = false) {
  return cn(btnBase, btnVariant[variant], btnSize[size], full && "w-full");
}

export function Button({ variant = "primary", size = "md", full, loading, className, children, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; full?: boolean; loading?: boolean }) {
  return (
    <button className={cn(buttonClass(variant, size, full), className)} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", size = "md", full, className, children }:
  { href: string; variant?: BtnVariant; size?: BtnSize; full?: boolean; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={cn(buttonClass(variant, size, full), className)}>{children}</Link>;
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card bg-card shadow-card border border-line/60", className)} {...rest}>{children}</div>;
}

/** The standard Indian veg / non-veg square mark. */
export function VegMark({ veg, className }: { veg: boolean; className?: string }) {
  return (
    <span role="img" aria-label={veg ? "Veg" : "Non-veg"}
      className={cn("inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]", veg ? "border-veg" : "border-nonveg", className)}>
      {veg ? <span className="size-2 rounded-full bg-veg" /> : <span className="size-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-nonveg" />}
    </span>
  );
}

export function DietBadge({ diet, className }: { diet: Diet; className?: string }) {
  const veg = diet === "veg";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", veg ? "bg-veg-soft text-veg" : "bg-nonveg-soft text-nonveg", className)}>
      <VegMark veg={veg} className="size-3.5" /> {veg ? "Veg" : "Non-veg"}
    </span>
  );
}

const SERVICE_NAME: Record<SwiggyService, string> = { food: "Swiggy", instamart: "Instamart", dineout: "Dineout", scenes: "Scenes" };
/** Required attribution next to any content that comes from Swiggy MCP (see docs/swiggy-mcp-notes.md brand rules). */
export function PoweredBy({ service, className }: { service: SwiggyService; className?: string }) {
  return (
    <div className={cn("flex w-full items-center gap-2 text-xs font-medium text-muted", className)}>
      <span className="inline-flex size-6 items-center justify-center rounded-[20%] bg-brand text-[11px] font-bold text-white" aria-hidden>
        {SERVICE_NAME[service][0]}
      </span>
      Powered by {SERVICE_NAME[service]}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-4 flex items-start gap-3">
      {back && (
        <Link href={back} aria-label="Back" className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white border border-line hover:bg-canvas">
          <ArrowLeft className="size-4" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-line/70", className)} />;
}

/** Notice box for info / warnings / errors. */
export function Notice({ tone = "info", children, className }: { tone?: "info" | "warn" | "error" | "ok"; children: React.ReactNode; className?: string }) {
  const tones = { info: "bg-brand-soft text-ink-2", warn: "bg-warn-soft text-warn", error: "bg-nonveg-soft text-danger", ok: "bg-veg-soft text-veg" };
  return <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl px-4 py-3 text-sm", tones[tone], className)}>{children}</div>;
}
