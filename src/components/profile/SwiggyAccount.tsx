"use client";
import { useState } from "react";
import { CheckCircle2, Link2, Unlink } from "lucide-react";
import { swiggyApi, type SwiggyStatus } from "@/lib/swiggy/client-api";
import { Button, buttonClass, Card, Notice, Skeleton } from "@/components/ui";
import { useLoad } from "@/components/explore/shared";

export function SwiggyAccount({ flag }: { flag?: string }) {
  const { data, error, loading } = useLoad<SwiggyStatus>(() => swiggyApi.status());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function disconnect() {
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/swiggy/disconnect", { method: "POST" });
      if (!res.ok) throw new Error("Couldn't disconnect. Please try again.");
      window.location.reload();
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't disconnect."); setBusy(false); }
  }

  const live = data?.mode === "live";
  return (
    <Card className="p-5">
      <h2 className="mb-1 text-lg font-bold">Swiggy account</h2>
      <p className="mb-4 text-sm text-muted">Powers restaurant menus, Instamart, Dineout and Scenes inside FlatMeals.</p>
      {flag === "connected" && <Notice tone="ok" className="mb-3">Swiggy account connected.</Notice>}
      {flag === "error" && <Notice tone="error" className="mb-3">We couldn&apos;t connect your Swiggy account. Please try again.</Notice>}
      {flag === "mock" && <Notice className="mb-3">This app is running on demo data, so there&apos;s nothing to connect.</Notice>}
      {loading && <Skeleton className="h-16" />}
      {error != null && <Notice tone="error">Couldn&apos;t check your Swiggy connection right now.</Notice>}
      {data && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${live ? "bg-veg-soft text-veg" : "bg-brand-soft text-brand"}`}>{live ? "Live Swiggy" : "Demo data"}</span>
            {live && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                {data.connected ? <><CheckCircle2 className="size-4 text-veg" aria-hidden /> Connected</> : "Not connected"}
              </span>
            )}
          </div>
          {!live && <p className="text-sm text-ink-2">Showing sample restaurants, products and events so you can try every screen.</p>}
          {live && (data.connected ? (
            <Button variant="secondary" onClick={disconnect} loading={busy}><Unlink className="size-4" aria-hidden /> Disconnect</Button>
          ) : (
            <a href="/api/swiggy/connect" className={buttonClass("primary", "md")}><Link2 className="size-4" aria-hidden /> Connect Swiggy</a>
          ))}
          {err && <Notice tone="error">{err}</Notice>}
          <p className="text-xs text-muted">Live Swiggy only works when the app runs on localhost (Swiggy&apos;s sign-in is limited to local development for now).</p>
        </div>
      )}
    </Card>
  );
}
