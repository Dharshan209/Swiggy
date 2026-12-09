// Supabase Edge Function (Deno): pushes survey rows to the Google Sheet via the Apps Script web app.
// Triggered by a Database Webhook on INSERT into public.responses, or manually with
//   POST { "mode": "resync" }
// Secrets: SHEET_WEBHOOK_URL, SHEET_SHARED_SECRET (+ built-in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).
import { createClient } from 'npm:@supabase/supabase-js@2';

const SHEET_WEBHOOK_URL = Deno.env.get('SHEET_WEBHOOK_URL') ?? '';
const SHEET_SHARED_SECRET = Deno.env.get('SHEET_SHARED_SECRET') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface ResponseRow {
  id: string;
  created_at: string;
  device_id: string;
  q1: string;
  q2: string;
  q3: string;
  q3_other: string | null;
  q4: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Push one row to the sheet. Marks the row synced on success, records sync_error on failure. */
async function pushRow(row: ResponseRow): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;
  try {
    const res = await fetch(SHEET_WEBHOOK_URL, {
      method: 'POST',
      redirect: 'follow', // Apps Script answers with a 302
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: SHEET_SHARED_SECRET,
        id: row.id,
        created_at: row.created_at,
        q1: row.q1,
        q2: row.q2,
        q3: row.q3,
        q3_other: row.q3_other,
        q4: row.q4,
        device_id: row.device_id,
      }),
    });
    const text = await res.text();
    let data: { ok?: boolean; error?: string } = {};
    try {
      data = JSON.parse(text);
    } catch {
      error = `Non-JSON response from Apps Script (HTTP ${res.status}): ${text.slice(0, 200)}`;
    }
    if (!error && !(res.ok && data.ok === true)) error = data.error ?? `Apps Script returned HTTP ${res.status}`;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  if (error) {
    await supabase.from('responses').update({ sync_error: error.slice(0, 500) }).eq('id', row.id);
    return { ok: false, error };
  }
  await supabase.from('responses').update({ synced_to_sheet: true, sync_error: null }).eq('id', row.id);
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  if (!SHEET_SHARED_SECRET || !SHEET_WEBHOOK_URL) return json({ error: 'Function secrets are not configured' }, 500);

  const provided = req.headers.get('x-webhook-secret') ?? '';
  if (!safeEqual(provided, SHEET_SHARED_SECRET)) return json({ error: 'Unauthorized' }, 401);

  let body: { mode?: string; type?: string; record?: ResponseRow };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  // Manual resync: push every row not yet synced, one by one.
  if (body.mode === 'resync') {
    const { data, error } = await supabase
      .from('responses')
      .select('id, created_at, device_id, q1, q2, q3, q3_other, q4')
      .eq('synced_to_sheet', false)
      .order('created_at', { ascending: true });
    if (error) return json({ error: error.message }, 500);
    let synced = 0;
    const failures: { id: string; error: string }[] = [];
    for (const row of (data ?? []) as ResponseRow[]) {
      const r = await pushRow(row);
      if (r.ok) synced++;
      else failures.push({ id: row.id, error: r.error ?? 'unknown' });
    }
    return json({ ok: failures.length === 0, total: (data ?? []).length, synced, failures }, failures.length ? 500 : 200);
  }

  // Database Webhook: { type, table, record, schema, old_record }
  if (body.type === 'INSERT' && body.record) {
    const r = await pushRow(body.record);
    return r.ok ? json({ ok: true }) : json({ ok: false, error: r.error }, 500); // 500 lets the webhook retry
  }

  return json({ error: 'Unsupported payload' }, 400);
});
