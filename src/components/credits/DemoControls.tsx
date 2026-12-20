"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, LinkButton, Notice } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { rupees } from "@/lib/format";
import type { Credit } from "@/lib/types";

export function DemoControls({ subId }: { subId: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ credit: Credit | null } | null>(null);

  async function end() {
    if (!subId) return;
    setLoading(true); setError(null);
    const { data, error: e } = await createClient().rpc("fm_demo_end_month", { p_sub: subId });
    setLoading(false);
    if (e) { setError(e.message); return; }
    setResult({ credit: (data as Credit | null) ?? null });
    router.refresh();
  }

  return (
    <Card className="border-2 border-dashed border-warn/50 bg-warn-soft p-4">
      <h2 className="font-bold text-warn">Demo controls</h2>
      <p className="mt-1 text-sm text-ink-2">For the demo video only. In real life this happens automatically at the end of each month.</p>
      {error && <Notice tone="error" className="mt-3">{error}</Notice>}
      {result ? (
        <div className="mt-3 space-y-3">
          <Notice tone="ok">{result.credit ? `Month ended. ${rupees(result.credit.amount_paise)} credit created from ${result.credit.meals_cancelled} skipped meals.` : "Month ended. No meals were skipped, so no credit was created."}</Notice>
          <LinkButton href="/plans/subscription" full>Renew for next month</LinkButton>
        </div>
      ) : (
        <Button variant="secondary" className="mt-3" full disabled={!subId} loading={loading} onClick={end}>End current month now</Button>
      )}
    </Card>
  );
}
