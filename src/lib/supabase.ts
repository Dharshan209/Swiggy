import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { computeFpHash, getDeviceId } from './device';

export interface ResponseInput {
  q1: string;
  q2: string;
  q3: string;
  q3_other: string | null;
  q4: string;
}
export type SubmitResult = 'ok' | 'already' | 'error';

/** The ONLY columns the anon role may insert. Never add id/created_at/synced_to_sheet/sync_error. */
export interface InsertPayload extends ResponseInput {
  device_id: string;
  fp_hash: string;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let client: SupabaseClient | null = null;
if (url && key) {
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
} else {
  console.warn(
    '[tortu] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing. Copy .env.example to .env and fill them in. ' +
      'Submitting will show the Error screen until they are set.',
  );
}

export function buildInsertPayload(r: ResponseInput, device_id: string, fp_hash: string): InsertPayload {
  return {
    device_id,
    fp_hash,
    q1: r.q1,
    q2: r.q2,
    q3: r.q3,
    q3_other: r.q3_other,
    q4: r.q4,
  };
}

export async function submitResponse(r: ResponseInput): Promise<SubmitResult> {
  if (!client) return 'error';
  try {
    const payload = buildInsertPayload(r, getDeviceId(), await computeFpHash());
    // No .select(): anon has no SELECT rights, so it would fail.
    const { error } = await client.from('responses').insert(payload);
    if (!error) return 'ok';
    if (error.code === '23505') return 'already'; // unique violation on device_id
    console.error('[tortu] insert failed', error);
    return 'error';
  } catch (e) {
    console.error('[tortu] insert threw', e);
    return 'error';
  }
}
