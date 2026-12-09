# Build: "Fill Tortu's Plate" — gamified campus food survey (mobile-first)

You are building a small, production-quality survey web app in this repo. Read this whole brief before writing code. Ask me only if something here is contradictory; otherwise make sensible choices and list them in the README.

## 1. Goal and constraints

- A 4-question survey for college students, wrapped in a light game: a turtle mascot ("Tortu") is hungry, every answer adds a food sticker to its plate, and after the last question the plate is full and Tortu celebrates.
- It must feel fast: open link → submitted in under 40 seconds.
- Mobile-first (360–430px wide phones). It must also look fine on desktop (centered phone-width column).
- **The question wording and answer labels below are final. Do not reword, reorder, add or remove anything.** The analysis dashboard matches answers by exact text.
- One response per phone (see §6).
- Data goes to Supabase first, then Supabase sends each new row to a Google Sheet (see §7–9).

## 2. Stack

- React 18 + Vite + TypeScript. No Next.js (this is a purely client-side app with no server rendering needs).
- Styling: Tailwind CSS.
- Animation: Framer Motion (keep it subtle).
- Supabase JS client v2.
- Audio: Web Audio API — **synthesize all sounds in code** (no audio files), so there are no licensing issues and nothing to download. Put this in `src/audio/`.
- Share card image: `html-to-image`.
- Deploy target: Vercel (static build). Add a `vercel.json` only if needed for SPA routing.
- Env vars (never commit `.env`; add `.env.example` with placeholder values): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. My local `.env` already contains the real values for the Supabase project `zkkvsocqrcdgrbxgvpqf` ("Swiggy survey"); the anon value is a publishable key (`sb_publishable_…`), which works with supabase-js v2 exactly like the legacy anon key.

## 3. Questions and exact labels (copy character-for-character)

Note: the price ranges use an **en dash `–`** (U+2013), not a hyphen.

**Q1. Where do you usually have your daily meals?** — multi-select, at least 1
- `Home-cooked meals`
- `Cooking by myself`
- `Home cooks / homemade meal services`
- `mess services`
- `food delivery apps (Swiggy, Zomato)`
- `Eating outside`

**Q2. How much do you currently spend per meal?** — single choice
- `₹100–₹200`
- `₹200–₹300`
- `₹300–₹400`
- `₹400+`

**Q3. What problems do you commonly face with your current food arrangements** — multi-select, at least 1
- `Poor quantity`
- `Too much oil`
- `Late delivery`
- `Taste`
- `Stale`
- `Others` → when selected, show a small optional text box (max 140 chars), stored separately as `q3_other`

**Q4. How much would you be willing to pay for a home-style meal?** — single choice
- `₹150–₹200`
- `₹200–₹250`
- `₹250–₹300`
- `₹300+`

Storage format: multi-select answers are stored as one string joined by `", "` (comma + space) **in the order listed above**, e.g. `mess services, food delivery apps (Swiggy, Zomato)`.

## 4. Mascot assets

The 12 stickers are **already in `public/mascot/`** as transparent WebP files (about 450×460 px, ~25–30 KB each). Use them as they are; don't recreate or redraw them. If any file is ever missing, fall back to a placeholder colored circle with the name so the app still runs. Filenames:

| File | Sticker |
|---|---|
| `teacup.webp` | Turtle in a teacup with hearts |
| `lollipop.webp` | Turtle holding a lollipop |
| `bbq.webp` | Turtle at a BBQ grill |
| `chef.webp` | Turtle chef with pan |
| `cupcakes.webp` | Turtle with a cupcake tray |
| `ramen.webp` | Turtle with a ramen bowl |
| `pizza.webp` | Turtle with pizza |
| `donut.webp` | Turtle in a donut float |
| `waffles.webp` | Turtle with waffles, fork and spoon |
| `popcorn.webp` | Turtle with popcorn and 3D glasses |
| `burger.webp` | Turtle with a burger |
| `cake.webp` | Turtle with strawberry cake |

Mapping:
- Welcome screen: `teacup`
- Q1 option cards each show a small sticker: Home-cooked meals → `waffles`, Cooking by myself → `chef`, Home cooks / homemade meal services → `cupcakes`, mess services → `ramen`, food delivery apps → `pizza`, Eating outside → `bbq`
- Q2 header mascot: `popcorn`
- Q3 header mascot: `burger`
- Q4 header mascot: `lollipop`
- Submitting: `donut` (gentle bob animation)
- Thank-you + personality card: `cake`
- Already-responded screen: `teacup`
- Mini-game: Tortu = `teacup` cropped/scaled as the catcher; falling items use small food icons (draw simple SVG foods in code: dumpling, roti, idli, samosa, apple) and "oil drops" (yellow drop SVG) as obstacles.

Add a small credit line on the Welcome and Thank-you screens: `Illustrations: Vecteezy` (muted, 11px). Keep it.

## 5. Screens and flow

Global layout: phone-width column (max 440px), safe-area padding, top bar with a 4-step progress indicator (a plate that fills with 4 stickers) and a mute/unmute button (always visible). Large tap targets (min 52px height), 16px+ body text, high contrast. Respect `prefers-reduced-motion`.

1. **Welcome** — Tortu (teacup), title "Help Tortu fill its plate 🍽️", one line: "4 quick taps · 30 seconds · anonymous". Primary button **Start**. The Start tap also unlocks/starts audio (browsers block sound before a user tap).
2. **Q1** — option cards in a 2-column grid with stickers; multi-select toggle state clearly visible; "Next" enabled once ≥1 selected.
3. **Q2** — single-choice list; tapping an option selects it and auto-advances after ~350ms (with a Back button available).
4. **Q3** — multi-select chips; "Others" reveals the text box; "Next" enabled once ≥1 selected.
5. **Q4** — single choice, auto-advance → submit.
6. **Submitting** — donut Tortu bobbing, "Serving your plate…". Show the thank-you screen **only after** Supabase confirms the insert.
7. **Thank-you** — cake Tortu, full plate animation, celebration sound, confetti (light). Show the **Food Personality card** (§10) with buttons: **Share on WhatsApp**, **Share card** (Web Share API with the PNG where supported; fallback download), and **Play Snack Catch** (optional mini-game, §11).
8. **Already responded** — shown on load if this phone already submitted: teacup Tortu, "You've already filled Tortu's plate — thank you!" plus Share and Play buttons.
9. **Error** — friendly retry screen if the insert fails for network reasons (keep their answers in memory and retry on tap).

Back navigation keeps previous answers. No login, no personal data collected.

### Neutral feedback rule (important for data quality)
Tortu's reaction and sound must be **identical for every option within Q1, Q2 and Q4** (a happy "added to plate" bounce + the same pop sound). Never react more positively to higher prices or particular food sources — that would bias the answers. In Q3, every problem option gets the same mild "hmm" reaction. Do not add any copy that implies a "right" answer.

## 6. One response per phone

Implement all layers:
1. On first visit create `device_id = crypto.randomUUID()` and store it in `localStorage` **and** a first-party cookie (1-year expiry). Reuse whichever exists.
2. After a confirmed submit, set `localStorage.tortu_submitted = "1"` (and a cookie). On load, if set → Already-responded screen.
3. Server side: `device_id` has a **UNIQUE** constraint in Supabase. If the insert fails with Postgres error code `23505`, treat it as "already responded" (set the local flag and show that screen).
4. Also compute a light, non-identifying fingerprint hash (SHA-256 of user agent + screen size + timezone + language + platform) and store it in a non-unique `fp_hash` column for later duplicate analysis only. Do not block on it.

## 7. Supabase database — ALREADY SET UP, do not run this SQL

The table, security rules and constraints below are **already live** in the Supabase project `zkkvsocqrcdgrbxgvpqf`, and they have been tested (anonymous insert works, anonymous read is denied, invalid price values are rejected). **Do not run, re-create or alter them.** Only save this SQL as `supabase/migrations/001_responses.sql` so the repo documents the schema.

Important for the client code: the `anon` role has **column-level INSERT rights only on** `device_id, fp_hash, q1, q2, q3, q3_other, q4`. The insert payload must contain only those columns (never `id`, `created_at`, `synced_to_sheet` or `sync_error`), otherwise Supabase returns a permission error. Prices must match the exact labels or the check constraint rejects the row.

```sql
create extension if not exists pgcrypto;

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  device_id text not null unique,
  fp_hash text,
  q1 text not null,
  q2 text not null,
  q3 text not null,
  q3_other text,
  q4 text not null,
  synced_to_sheet boolean not null default false,
  sync_error text
);

alter table public.responses enable row level security;

-- Anonymous visitors may only INSERT. No select/update/delete.
create policy "anon can insert" on public.responses
  for insert to anon with check (true);

alter table public.responses
  add constraint q2_valid check (q2 in ('₹100–₹200','₹200–₹300','₹300–₹400','₹400+')),
  add constraint q4_valid check (q4 in ('₹150–₹200','₹200–₹250','₹250–₹300','₹300+')),
  add constraint q1_len check (char_length(q1) between 1 and 300),
  add constraint q3_len check (char_length(q3) between 1 and 300),
  add constraint q3_other_len check (q3_other is null or char_length(q3_other) <= 140),
  add constraint device_id_len check (char_length(device_id) between 8 and 100);

-- anon may only insert the answer columns, never set sync fields
revoke all on public.responses from anon;
grant insert (device_id, fp_hash, q1, q2, q3, q3_other, q4) on public.responses to anon;

create index responses_unsynced_idx on public.responses (created_at) where synced_to_sheet = false;
```

Client insert: `supabase.from('responses').insert({...})` **without** `.select()` (anon has no SELECT rights; `.select()` would fail).

## 8. Supabase Edge Function `sync-to-sheet` (Deno, `supabase/functions/sync-to-sheet/index.ts`)

Write the code in the repo. **Do not deploy it or create the Database Webhook yourself** — that will be done separately once the Apps Script URL exists. Document the deploy steps in the README anyway.

- Triggered by a **Supabase Database Webhook** on `INSERT` into `public.responses` (I will configure it in the dashboard; document the exact steps in the README). Payload shape: `{ type, table, record, schema, old_record }`.
- Also support a manual **resync** mode: `POST { "mode": "resync" }` → fetch all rows where `synced_to_sheet = false` and push them one by one.
- Env/secrets: `SHEET_WEBHOOK_URL` (Apps Script web app URL), `SHEET_SHARED_SECRET`, plus the built-in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-side only).
- Verify the incoming request carries a secret header (`x-webhook-secret` = `SHEET_SHARED_SECRET`, configured in the Database Webhook's HTTP headers). Reject otherwise.
- POST to the Apps Script URL with JSON body: `{ secret, id, created_at, q1, q2, q3, q3_other, q4, device_id }`. Use `redirect: "follow"` (Apps Script answers with a 302).
- On `{ ok: true }` (or `{ ok: true, duplicate: true }`) set `synced_to_sheet = true`; on failure store the message in `sync_error` and return 500 so the webhook can retry.

## 9. Google Apps Script webhook (put the code in `apps-script/Code.gs` and explain deployment in the README)

The sheet already exists with a tab named **`Responses`** and a dashboard built on it. **Column layout is fixed:**

| Col | Content |
|---|---|
| A | Timestamp (real date-time, Asia/Kolkata) |
| B | Response ID (Supabase `id`) |
| C | Q1 |
| D | Q2 |
| E | Q3 |
| F | Q3 Others text |
| G | Q4 |
| H–K | **Formulas — never write here** (ARRAYFORMULA in row 1 fills them) |
| L | Device ID |

Requirements:
- `doPost(e)`: parse JSON, check `secret` against a Script Property `SHARED_SECRET` (Apps Script cannot read request headers, so the secret travels in the body).
- Use `LockService.getScriptLock().waitLock(20000)` around the write.
- **Idempotency**: if the Response ID already exists in column B, return `{ ok: true, duplicate: true }` without writing.
- **Do not use `appendRow` or `getLastRow()`** — the ARRAYFORMULAs in H–K make `getLastRow()` point to the bottom of the sheet. Find the next row as (number of non-empty cells in A2:A) + 2.
- Write A–G with `getRange(row, 1, 1, 7).setValues([...])` and L with `getRange(row, 12).setValue(device_id)`. Column A must be a real `Date` (`new Date(created_at)`), so date-based counts work.
- Return JSON via `ContentService` with MIME type JSON.
- Deploy as Web app: Execute as **Me**, access **Anyone**.

## 10. Food Personality card (thank-you screen)

Deterministic, playful, never judgmental. Pick the first rule that matches:
1. Q1 includes `Cooking by myself` → **"The Hostel Chef"** (chef sticker)
2. Q1 includes `food delivery apps (Swiggy, Zomato)` → **"The Delivery Pro"** (pizza)
3. Q1 includes `mess services` → **"The Mess Veteran"** (ramen)
4. Q1 includes `Home cooks / homemade meal services` → **"The Ghar-Ka-Khana Fan"** (cupcakes)
5. Q1 includes `Eating outside` → **"The Food Explorer"** (bbq)
6. Otherwise → **"The Home-Food Loyalist"** (waffles)

Card (1080×1350 when exported, scaled to screen): sticker, title, one fun line, "I helped Tortu fill its plate 🐢", and the survey link. WhatsApp share text: `I'm "{title}" 🐢🍽️ — help Tortu fill its plate (30 sec): {url}`.

## 11. Optional mini-game: "Tortu's Snack Catch" (only after submitting)

- Never shown before submission; never writes to Supabase; purely for fun and sharing.
- 15-second round. Tortu sits at the bottom; the player drags (touch/mouse) left–right. Food items fall at increasing speed: +1 point each. Oil drops: −1 point and a small shake. Simple countdown and score.
- Render with a `<canvas>` + `requestAnimationFrame`, capped at 60 fps, sized to the container, crisp on high-DPI screens. Pause when the tab is hidden.
- End screen: score, best score (localStorage), **Play again**, **Share score** (WhatsApp text: `I caught {score} snacks for Tortu 🐢 — your turn: {url}`).
- Sounds: catch blip, oil "splat", end jingle (all synthesized). Haptic `navigator.vibrate(15)` on catch where supported (Android); no-op on iPhone.

## 12. Audio design (`src/audio/`)

- One shared `AudioContext`, created/resumed on the Start tap.
- Background loop: soft, slow synthesized melody (pentatonic, triangle wave, gentle low-pass), master volume ~0.12, loops seamlessly. Starts after Start; ducks during celebration.
- SFX: `tap`, `select` (same for every option), `hmm` (Q3), `next`, `celebrate`, `catch`, `splat`, `gameEnd`.
- Mute button toggles everything; remember the choice in localStorage. Start muted automatically if the user had muted before.
- Haptics helper: `vibrate(ms)` that silently no-ops when unsupported or when reduced motion is set.

## 13. Visual style

- Theme matching the turtle: light cream background (#FFFBF2), mint/green accents (#7BC47F primary, #2F6B3A for text on light), soft cards with 16px radius and subtle shadows, dark readable text (#1F2A24). No orange UI accents.
- Font: system UI stack or "Nunito" (self-hosted via `@fontsource/nunito`).
- Selected states: green border + light green fill + check icon (not color alone).
- Keep copy short, friendly, English.

## 14. Quality bar and deliverables

- Clean structure: `src/screens/`, `src/components/`, `src/game/`, `src/audio/`, `src/lib/supabase.ts`, `src/lib/device.ts`, `src/data/questions.ts` (single source of truth for labels).
- Unit test (Vitest) for: answer joining/order, personality rules, and that every label in `questions.ts` exactly matches §3 (include the en dash check).
- Lighthouse mobile performance ≥ 90; total JS < 250 KB gzipped; images lazy-loaded except the current screen's.
- `README.md` with step-by-step setup: env vars, running locally, the database schema (already applied — just point to the migration file), deploying the Edge Function and setting its secrets, creating the Database Webhook (table, INSERT event, URL, `x-webhook-secret` header), deploying the Apps Script and setting `SHARED_SECRET`, deploying to Vercel, and a test checklist:
  - [ ] iPhone Safari and Android Chrome: audio starts only after Start, mute works
  - [ ] Submitting twice from the same phone shows "Already responded"
  - [ ] A new row appears in the Sheet within seconds, filling only A–G and L
  - [ ] Timestamp in column A is a real date (not text)
  - [ ] Labels in the sheet match exactly (en dash in price bands)
  - [ ] Mini-game runs smoothly and never sends data
- `.gitignore` must exclude `.env*` (except `.env.example`). Never commit keys.

Build it step by step: scaffold → data/questions + tests → screens and flow → Supabase insert + dedupe → audio → personality card + share → mini-game → Edge Function → Apps Script → README. Commit after each step with a clear message.
