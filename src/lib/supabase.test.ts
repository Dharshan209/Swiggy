import { describe, expect, it } from 'vitest';
import { buildInsertPayload } from './supabase';

describe('insert payload', () => {
  it('contains only the seven anon-insertable columns', () => {
    const p = buildInsertPayload({ q1: 'a', q2: 'b', q3: 'c', q3_other: null, q4: 'd' }, 'dev-12345678', 'fp');
    expect(Object.keys(p).sort()).toEqual(['device_id', 'fp_hash', 'q1', 'q2', 'q3', 'q3_other', 'q4']);
  });
});
