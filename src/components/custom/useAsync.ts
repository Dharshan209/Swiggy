"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Runs `fn` whenever `key` changes (null = idle). Loading state is derived, so no synchronous setState in effects. */
export function useAsync<T>(key: string | null, fn: () => Promise<T>) {
  const [nonce, setNonce] = useState(0);
  const [res, setRes] = useState<{ k: string | null; data?: T; error?: unknown }>({ k: null });
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; });
  const k = key === null ? null : `${key}#${nonce}`;

  useEffect(() => {
    if (k === null) return;
    let cancelled = false;
    fnRef.current().then(
      (data) => { if (!cancelled) setRes({ k, data }); },
      (error) => { if (!cancelled) setRes({ k, error }); },
    );
    return () => { cancelled = true; };
  }, [k]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const settled = k !== null && res.k === k;
  return { loading: k !== null && !settled, data: settled ? res.data : undefined, error: settled ? res.error : undefined, retry };
}
