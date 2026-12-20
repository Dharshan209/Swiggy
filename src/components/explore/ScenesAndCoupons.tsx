"use client";
import { Ticket } from "lucide-react";
import { swiggyApi } from "@/lib/swiggy/client-api";
import { EmptyState, PoweredBy, Skeleton } from "@/components/ui";
import { rupees } from "@/lib/format";
import { CardSkeletons, ErrorNotice, SectionHead, Thumb, useLoad } from "./shared";

export function Scenes() {
  const { data, error, loading } = useLoad(() => swiggyApi.events());
  return (
    <section>
      <SectionHead title="Weekend plans on Scenes" subtitle="Gigs, comedy and things to do with your flat." />
      <PoweredBy service="scenes" className="mb-3" />
      {loading && <CardSkeletons n={4} />}
      {error != null && <ErrorNotice error={error} />}
      {data && data.length === 0 && <EmptyState title="No events right now" body="Check back closer to the weekend." />}
      {data && data.length > 0 && (
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
          {data.slice(0, 8).map((e) => (
            <li key={e.id} className="w-56 shrink-0 snap-start overflow-hidden rounded-card border border-line bg-white shadow-card md:w-auto">
              <Thumb src={e.imageUrl} className="aspect-[4/3] w-full object-cover" />
              <div className="p-3">
                {e.category && <p className="text-xs font-bold uppercase tracking-wide text-brand">{e.category}</p>}
                <p className="line-clamp-2 font-bold">{e.title}</p>
                <p className="truncate text-sm text-muted">{[e.dateLabel, e.venue].filter(Boolean).join(" · ")}</p>
                {e.pricePaiseFrom != null && <p className="mt-1 text-sm font-semibold">From {rupees(e.pricePaiseFrom)}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Coupons() {
  const { data, error, loading } = useLoad(() => swiggyApi.coupons());
  return (
    <section>
      <SectionHead title="Student coupons" subtitle="Offers you can use on Swiggy orders." />
      <PoweredBy service="food" className="mb-3" />
      {loading && <Skeleton className="h-24" />}
      {error != null && <ErrorNotice error={error} />}
      {data && data.length === 0 && <EmptyState title="No coupons right now" />}
      {data && data.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((c) => (
            <li key={c.code} className="flex gap-3 rounded-card border border-dashed border-brand/50 bg-brand-soft p-4">
              <Ticket className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0">
                <p className="font-extrabold tracking-wide">{c.code}</p>
                <p className="font-semibold">{c.title}</p>
                {c.description && <p className="text-sm text-ink-2">{c.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
