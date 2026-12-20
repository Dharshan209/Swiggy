"use client";
import { useEffect, useState } from "react";
import { MailCheck, GraduationCap, ChefHat } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Notice } from "@/components/ui";

type State = "idle" | "sent";

function friendlyError(message: string, status?: number): string {
  const m = message.toLowerCase();
  if (status === 429 || m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Too many emails sent — try again in a few minutes.";
  if (m.includes("invalid") && m.includes("email")) return "That email address doesn't look right. Please check it.";
  if (m.includes("fetch") || m.includes("network")) return "Couldn't reach the server. Check your internet and try again.";
  return message || "Something went wrong. Please try again.";
}

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [cooldown, setCooldown] = useState(0);
  const [demoLoading, setDemoLoading] = useState<"student" | "kitchen" | null>(null);
  const router = useRouter();

  // Demo accounts for judges and the demo video (seeded by supabase/seed/demo_data.sql).
  async function demoLogin(kind: "student" | "kitchen") {
    setDemoLoading(kind);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({
      email: kind === "student" ? "student.demo@flatmeals.test" : "kitchen.demo@flatmeals.test",
      password: "FlatMeals@2026",
    });
    if (err) {
      setDemoLoading(null);
      setError(friendlyError(err.message, err.status));
      return;
    }
    router.replace(kind === "kitchen" ? "/kitchen" : next);
    router.refresh();
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean) { setError("Enter your email address."); return; }
    setSending(true);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setSending(false);
    if (err) {
      setError(friendlyError(err.message, err.status));
      return;
    }
    setEmail(clean);
    setState("sent");
    setCooldown(60);
  }

  if (state === "sent") {
    return (
      <div className="mt-6 space-y-4" aria-live="polite">
        <div className="rounded-card border border-line bg-white p-5 shadow-card">
          <MailCheck className="mb-3 size-8 text-veg" aria-hidden />
          <h2 className="text-lg font-bold">Check your inbox</h2>
          <p className="mt-1 text-ink-2">We sent a sign-in link to <strong className="break-all">{email}</strong>. Tap it on this device to continue.</p>
          <p className="mt-3 text-sm text-muted">The email can take a minute to arrive. If you don&apos;t see it, check your spam or promotions folder.</p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button variant="secondary" full disabled={cooldown > 0} loading={sending} onClick={() => send()}>
          {cooldown > 0 ? `Resend link in ${cooldown}s` : "Resend link"}
        </Button>
        <button type="button" onClick={() => { setState("idle"); setError(null); }} className="min-h-11 w-full text-sm font-semibold text-brand">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="mt-6 space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email address</label>
        <input id="email" type="email" inputMode="email" autoComplete="email" autoFocus required value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu"
          className="h-12 w-full rounded-xl border border-line bg-white px-4 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" size="lg" full loading={sending}>{sending ? "Sending link…" : "Send magic link"}</Button>

      <div className="pt-2">
        <div className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted">
          <span className="h-px flex-1 bg-line" /> or try a demo account <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button type="button" variant="secondary" loading={demoLoading === "student"} disabled={demoLoading !== null} onClick={() => demoLogin("student")}>
            <GraduationCap className="size-4" aria-hidden /> Student
          </Button>
          <Button type="button" variant="secondary" loading={demoLoading === "kitchen"} disabled={demoLoading !== null} onClick={() => demoLogin("kitchen")}>
            <ChefHat className="size-4" aria-hidden /> Kitchen
          </Button>
        </div>
        <p className="mt-2 text-center text-xs text-muted">Demo accounts come with sample plans and meals. No email needed.</p>
      </div>
    </form>
  );
}
