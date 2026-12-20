# Swiggy FlatMeals — build spec (prototype for Swiggy Food for Thought 2.0)

A new section of Swiggy for **college students living in flats** who struggle with daily food. Two ways to eat:

1. **Monthly subscription** — lunch + dinner every day for 30 days (60 meals).
   - **Veg ₹7,500/month** (₹125.00 per meal) · **Non-veg ₹8,500/month** (₹141.67 per meal). Prices live in `fm_plan_prices`.
   - **Fixed delivery times:** lunch **1:00 PM**, dinner **8:30 PM** (IST).
   - A student can **cancel any single meal up to 2 hours before delivery** (lunch by 11:00 AM, dinner by 6:30 PM) and **undo** that cancellation before the same deadline.
   - When the month ends, the value of cancelled meals (count × per-meal price) becomes **credit**. Credit is taken off the **next month's subscription** automatically, and **expires 15 days after the month ends** if not used.
   - **No pausing** the subscription. One active subscription at a time.
2. **Custom plan (pay per meal)** — the student builds their own: pick a dish for each meal slot (lunch / dinner) from real Swiggy restaurant menus, for **one day** or **a week (up to 7 days)**. Price = sum of the dishes chosen. **No weekly discount.**

Both have **Veg / Non-veg modes**. A veg plan can never include non-veg dishes (also enforced in the database).

Two sides: **Student app** and **Kitchen / ops dashboard**. Mobile-first, but it must also look good on desktop.

Payments are **simulated** (UPI / card demo screen; nothing is charged). Login is **real email sign-in** (Supabase magic link).

## Stack and conventions

- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4.** This is NOT the Next.js you know: read `node_modules/next/dist/docs/` before using an API you are unsure of. `middleware.ts` is now **`src/proxy.ts`** (already written). `cookies()`/`headers()` are async. `cacheComponents` is **off**.
- **Supabase** (`@supabase/ssr`). Server: `import { createClient, requireProfile, requireKitchen } from "@/lib/supabase/server"`. Browser: `import { createClient } from "@/lib/supabase/client"`.
- **All writes go through Postgres RPCs** (tables are read-only for app users). See `supabase/migrations/001_flatmeals.sql`:
  - `fm_create_subscription(p_diet, p_start, p_method)` → subscription row (applies credits, creates 60 meal slots, records a demo payment). `p_method`: `'upi' | 'card'`. Fails if an active subscription exists.
  - `fm_set_meal_cancelled(p_slot, p_cancel boolean)` → meal slot row (enforces the 2-hour deadline).
  - `fm_create_custom_order(p_plan_type 'day'|'week', p_diet, p_items jsonb, p_method)` → custom order. Items: `CustomOrderItemInput[]` from `@/lib/types`.
  - `fm_demo_end_month(p_sub)` → credit row (or null). **Demo helper** to fast-forward a month for the demo video; show it in a clearly labelled "Demo controls" area only.
  - `fm_kitchen_day(p_date)` → `KitchenDayRow[]` (kitchen role only).
  - Profiles: students may `update` `full_name, phone, diet_pref, flat_address, swiggy_address_id` on their own row.
  - Kitchen may insert/update/delete `fm_daily_menu`.
  - DB errors come back as readable messages (e.g. "too late: meals can only be changed up to 2 hours before delivery") — show them to the user.
- **Money is in paise everywhere** (integers). Format with `rupees()` from `@/lib/format`. Dates/times: always India time, use helpers in `@/lib/format` (`todayIST`, `addDays`, `dayLabel`, `dateTimeIST`, `timeLeft`, `SLOT_INFO`).
- **Types:** `@/lib/types` (DB rows) and `@/lib/swiggy/types` (Swiggy data). Don't redefine them.
- **UI primitives:** `@/components/ui` — `Button`, `LinkButton`, `Card`, `VegMark`, `DietBadge`, `PoweredBy`, `PageHeader`, `EmptyState`, `Skeleton`, `Notice`. Icons: `lucide-react`. Colours via Tailwind tokens: `bg-brand`, `text-ink`, `text-ink-2`, `text-muted`, `border-line`, `bg-canvas`, `bg-brand-soft`, `text-veg`, `bg-veg-soft`, `text-nonveg`, `bg-nonveg-soft`, `rounded-card`, `shadow-card`. Friendly stickers for empty/success states: `/mascot/*.webp` (teacup, chef, ramen, pizza, cake, donut, waffles, cupcakes, bbq, burger, popcorn, lollipop).
- Signed-in pages live in `src/app/(app)/…` and are wrapped by the shell (bottom tabs on mobile, sidebar on desktop). Kitchen pages must call `requireKitchen()`.
- **Swiggy MCP**: never call it from the browser. Server code uses `getSwiggy()` from `@/lib/swiggy` (returns a `SwiggyGateway`, live or mock). Browser code uses `swiggyApi` from `@/lib/swiggy/client-api` (calls `/api/swiggy/*`). Anything shown from Swiggy must carry `<PoweredBy service="food|instamart|dineout|scenes" />` on its own row near the content (brand rule). Never call Swiggy "official" or claim endorsement. Don't quote ETAs/offers the data doesn't include.
- **Design bar:** clean, airy, Swiggy-like. 16px+ body text, 44px+ tap targets, clear hierarchy, sticky bottom CTA on mobile flows, generous spacing, skeletons while loading, friendly empty states, every error shown in plain words. Mobile first (375px), then `md:` layouts for desktop (grids, side panels). Accessible: labels, focus states, `aria-*` where needed, not colour-only status.
- Keep files small and readable. Server Components by default; `"use client"` only where needed. Use Server Actions or client Supabase RPC calls for mutations, then `router.refresh()`.

## Routes (owner in brackets)

Public:
- `/` landing page [E] · `/login` email sign-in [E] · `/auth/callback` (route handler: exchange code, redirect to `next` or `/home`) [E]

Student (inside `(app)`):
- `/home` dashboard: today's lunch & dinner with cancel countdown, active plan, credit balance, quick actions, a strip of Swiggy extras [E]
- `/plans` choose Subscription vs Custom, veg/non-veg toggle, price comparison [B]
- `/plans/subscription` pick diet + start date, see menu preview, price breakdown with credits applied → pay [B]
- `/plans/custom` builder: Day or Week, veg/non-veg, browse Swiggy restaurants & dishes per slot, running total → pay [C]
- `/meals` subscription calendar (30 days × lunch/dinner) with cancel/undo, plus custom-order meals; deadline countdowns [B]
- `/credits` credit wallet: earned, applied, expiring, history, and "Demo controls: end this month now" [B]
- `/explore` Swiggy extras via MCP: Instamart "flat essentials" (milk, bread, eggs, maggi…) with add-to-cart; Dineout "eat out with flatmates" (esp. after cancelling a meal) with slot lookup; Scenes events; Swiggy coupons [E]
- `/track/[kind]/[id]` meal tracking timeline for today's meal (uses `swiggyApi.track` for a Swiggy order id when present, otherwise a computed timeline from delivery time) [E]
- `/profile` name, phone, flat address, diet preference, Swiggy account connect/disconnect + mode badge, sign out [E]

Kitchen (inside `(app)/kitchen`, `requireKitchen()`):
- `/kitchen` dashboard: date picker (today/tomorrow), counts per slot × diet (to cook vs cancelled), custom orders, cancellations in last 24h, revenue (payments), active subscribers, outstanding credit liability [D]
- `/kitchen/menu` plan the subscription menu for the next 7 days per slot × diet; pick dishes from real Swiggy restaurant menus via `swiggyApi` (search) or type a house dish [D]
- `/kitchen/subscribers` list of subscribers: plan, diet, start/end, meals cancelled, credit [D]

Swiggy integration:
- `src/lib/swiggy/**` (gateway: `index.ts` exporting `getSwiggy()`, `live.ts`, `mock.ts`, `oauth.ts`, fixtures) and `src/app/api/swiggy/**` route handlers matching `client-api.ts` exactly [A]

Shared payment UI: `src/components/payment/PaymentSheet.tsx` [B] — props:
```ts
{ open: boolean; amountPaise: number; title: string; lines?: { label: string; valuePaise: number }[];
  onClose(): void; onPay(method: "upi" | "card"): Promise<void>; }
```
Demo UPI / card screen (clearly labelled "Demo payment — no money is charged"), processing animation, success tick. C imports it.

## Ownership rule
Only create/edit files in the folders you own. Shared files (`src/lib/*`, `src/components/ui`, `src/components/shell`, `src/proxy.ts`, `src/app/layout.tsx`, `globals.css`, the SQL) are owned by the lead: if you need a change there, put a note in your final report instead of editing. Don't run `git` commands. Don't install packages without saying so in your report (prefer what's installed: lucide-react, zod, date-fns, date-fns-tz, clsx, @modelcontextprotocol/sdk, @supabase/*).

Before you finish: run `npx tsc --noEmit -p .` and `npx eslint <your folders>` and fix errors in your files (errors in other agents' unfinished files are not yours). Then report: files created, anything the lead must do, and any doubts.
