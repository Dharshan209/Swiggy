"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, GraduationCap, ChefHat, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Notice } from "@/components/ui";
import { cn } from "@/lib/format";

type Mode = "signin" | "signup";
const MIN_PASSWORD = 8;

function friendlyError(message: string, status?: number): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Wrong email or password. Check them and try again.";
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("already exists"))
    return "An account with this email already exists. Sign in instead.";
  if (m.includes("email not confirmed")) return "This account isn't confirmed yet. Check your inbox for the confirmation email.";
  if (m.includes("password") && (m.includes("at least") || m.includes("short") || m.includes("weak")))
    return `Use a stronger password: at least ${MIN_PASSWORD} characters.`;
  if (status === 429 || m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Too many attempts. Wait a minute and try again.";
  if (m.includes("invalid") && m.includes("email")) return "That email address doesn't look right. Please check it.";
  if (m.includes("fetch") || m.includes("network")) return "Couldn't reach the server. Check your internet and try again.";
  return message || "Something went wrong. Please try again.";
}

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [confirmSent, setConfirmSent] = useState(false);
  const [demoLoading, setDemoLoading] = useState<"student" | "kitchen" | null>(null);

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
  }

  function goIn(isKitchen = false) {
    router.replace(isKitchen ? "/kitchen" : next);
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (mode === "signup" && !name.trim()) return setError("Enter your name.");
    if (!cleanEmail) return setError("Enter your email address.");
    if (password.length < (mode === "signup" ? MIN_PASSWORD : 1))
      return setError(mode === "signup" ? `Password must be at least ${MIN_PASSWORD} characters.` : "Enter your password.");

    setBusy(true);
    setError(null);
    const supabase = createClient();

    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (err) { setBusy(false); return setError(friendlyError(err.message, err.status)); }
      return goIn();
    }

    const { data, error: err } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setBusy(false);
    if (err) return setError(friendlyError(err.message, err.status));
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities && data.user.identities.length === 0)
      return setError("An account with this email already exists. Sign in instead.");
    if (data.session) return goIn(); // email confirmation is off: signed in straight away
    setEmail(cleanEmail);
    setConfirmSent(true); // email confirmation is still on in Supabase
  }

  // Demo accounts for judges and the demo video (seeded by supabase/seed/demo_data.sql).
  async function demoLogin(kind: "student" | "kitchen") {
    setDemoLoading(kind);
    setError(null);
    const { error: err } = await createClient().auth.signInWithPassword({
      email: kind === "student" ? "student.demo@flatmeals.test" : "kitchen.demo@flatmeals.test",
      password: "FlatMeals@2026",
    });
    if (err) { setDemoLoading(null); return setError(friendlyError(err.message, err.status)); }
    goIn(kind === "kitchen");
  }

  if (confirmSent) {
    return (
      <div className="mt-6 space-y-4" aria-live="polite">
        <div className="rounded-card border border-line bg-white p-5 shadow-card">
          <MailCheck className="mb-3 size-8 text-veg" aria-hidden />
          <h2 className="text-lg font-bold">Confirm your email</h2>
          <p className="mt-1 text-ink-2">We sent a confirmation link to <strong className="break-all">{email}</strong>. Open it once, then sign in with your password.</p>
        </div>
        <Button variant="secondary" full onClick={() => { setConfirmSent(false); switchMode("signin"); }}>Back to sign in</Button>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Sign in or create an account" className="mb-5 grid grid-cols-2 rounded-xl bg-line/60 p-1">
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
            className={cn("min-h-10 rounded-lg text-sm font-semibold transition", mode === m ? "bg-white text-ink shadow-sm" : "text-muted")}>
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        {mode === "signup" && (
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">Your name</label>
            <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Arjun Mehta" className={inputClass} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email address</label>
          <input id="email" type="email" inputMode="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" className={inputClass} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">Password</label>
          <div className="relative">
            <input id="password" type={showPassword ? "text" : "password"} value={password}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? `At least ${MIN_PASSWORD} characters` : "Your password"}
              className={cn(inputClass, "pr-12")} />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink">
              {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" full loading={busy}>
          {mode === "signin" ? (busy ? "Signing in…" : "Sign in") : (busy ? "Creating account…" : "Create account")}
        </Button>
        <p className="text-center text-sm text-muted">
          {mode === "signin" ? "New here? " : "Already have an account? "}
          <button type="button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")} className="font-semibold text-brand">
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>

      <div className="mt-6">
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
        <p className="mt-2 text-center text-xs text-muted">Demo accounts come with sample plans and meals.</p>
      </div>
    </div>
  );
}
