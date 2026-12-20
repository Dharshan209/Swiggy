"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SwiggyApiError } from "@/lib/swiggy/client-api";
import { Notice, Skeleton } from "@/components/ui";

export interface Loaded<T> { data: T | null; error: unknown; loading: boolean }

/** Runs `fn` once on mount. */
export function useLoad<T>(fn: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ data: null, error: null, loading: true });
  useEffect(() => {
    let alive = true;
    fn().then(
      (data) => alive && setState({ data, error: null, loading: false }),
      (error) => alive && setState({ data: null, error, loading: false }),
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

export function ErrorNotice({ error }: { error: unknown }) {
  if (error instanceof SwiggyApiError && error.code === "SWIGGY_AUTH_REQUIRED") {
    return (
      <Notice tone="warn">
        Connect your Swiggy account to see this. <Link href="/profile" className="font-bold underline">Go to profile</Link>
      </Notice>
    );
  }
  const msg = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  return <Notice tone="error">{msg}</Notice>;
}

export function CardSkeletons({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => <Skeleton key={i} className="h-44" />)}
    </div>
  );
}

export function SectionHead({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-bold md:text-xl">{title}</h2>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </div>
  );
}

/* eslint-disable @next/next/no-img-element */
export const Thumb = ({ src, className }: { src: string | null; className?: string }) =>
  src ? <img src={src} alt="" loading="lazy" className={className} /> : <div className={className} style={{ background: "var(--color-brand-soft)" }} aria-hidden />;
