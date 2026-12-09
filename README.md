# Fill Tortu's Plate

A 4-question, mobile-first campus food survey wrapped in a light game. React 18 + Vite + TypeScript, Tailwind, Framer Motion, Supabase (insert-only from the browser), with a Supabase Edge Function that mirrors each new row into a Google Sheet through an Apps Script web app.

```
Browser --insert--> Supabase (responses) --Database Webhook--> Edge Function sync-to-sheet --POST--> Apps Script --> Google Sheet
```

## 1. Environment variables

```bash
cp .env.example .env
```

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the publishable key (`sb_publishable_...`) or legacy anon key |

`.env` is git-ignored; never commit it. If the variables are missing the app still runs: it logs a console warning and the submit step falls through to the Error screen.

## 2. Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run test         # Vitest
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production build into dist/
```

## 3. Database schema

Already applied in the Supabase project. It is documented in `supabase/migrations/001_responses.sql`. Do not re-run it. The `anon` role can only INSERT the columns `device_id, fp_hash, q1, q2, q3, q3_other, q4`, so the client never sends anything else and never calls `.select()`.

## 4. Deploy the Edge Function

Requires the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
supabase login
supabase link --project-ref <project-ref>
supabase secrets set SHEET_WEBHOOK_URL="<Apps Script web app URL>" SHEET_SHARED_SECRET="<long random string>"
supabase functions deploy sync-to-sheet --no-verify-jwt
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically. `--no-verify-jwt` is used because requests are authenticated with the `x-webhook-secret` header instead.

Manual resync of unsynced rows:

```bash
curl -X POST "https://<project-ref>.supabase.co/functions/v1/sync-to-sheet" \
  -H "x-webhook-secret: <SHEET_SHARED_SECRET>" -H "content-type: application/json" \
  -d '{"mode":"resync"}'
```

## 5. Create the Database Webhook

Supabase Dashboard > Database > Webhooks > Create a new hook:

- Name: `sync-to-sheet`
- Table: `public.responses`
- Events: `Insert` only
- Type: HTTP Request, method `POST`
- URL: `https://<project-ref>.supabase.co/functions/v1/sync-to-sheet`
- HTTP headers: add `x-webhook-secret` = the same `SHEET_SHARED_SECRET`; keep `Content-Type: application/json`
- Timeout: 5000 ms or more

## 6. Deploy the Apps Script

1. Open the Google Sheet (tab named `Responses`) > Extensions > Apps Script.
2. Paste `apps-script/Code.gs` over the default file.
3. Project Settings > Script Properties > add `SHARED_SECRET` = the same secret as above.
4. Deploy > New deployment > type Web app > Execute as: Me > Who has access: Anyone. Authorize when prompted.
5. Copy the Web app URL into the `SHEET_WEBHOOK_URL` secret (step 4).
6. Set the spreadsheet time zone to Asia/Kolkata (File > Settings) so column A displays IST. The cell holds a real Date value.

After any change to `Code.gs`, create a new deployment version (Deploy > Manage deployments > edit > New version).

Column layout (fixed): A timestamp, B response ID, C Q1, D Q2, E Q3, F Q3 other, G Q4, H-K formulas (never written), L device ID.

## 7. Deploy to Vercel

1. Import the repo in Vercel. Framework preset: Vite (build `npm run build`, output `dist`).
2. Add the env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (all environments).
3. Deploy. No `vercel.json` is needed: the app is a single page with no client-side routes.

## 8. Test checklist

- [ ] iPhone Safari and Android Chrome: audio starts only after Start, mute works
- [ ] Submitting twice from the same phone shows "Already responded"
- [ ] A new row appears in the Sheet within seconds, filling only A-G and L
- [ ] Timestamp in column A is a real date (not text)
- [ ] Labels in the sheet match exactly (en dash in price bands)
- [ ] Mini-game runs smoothly and never sends data

## 9. Choices made

- Tailwind v4 via `@tailwindcss/vite`; Nunito self-hosted via `@fontsource/nunito` (400/700/800, latin subsets load on demand).
- Stickers live in `public/mascot/` (moved from the repo-root `mascot/`). Missing files fall back to a coloured circle with the name. Only the current screen's mascot is eager; option stickers and the card are lazy.
- Neutral feedback: `QuestionScreen` plays one sound/animation per question type, independent of the option chosen (pop + bounce for Q1/Q2/Q4, one mild "hmm" wobble for Q3). The top-bar plate uses fixed stickers per step, never answer-dependent.
- Multi-select answers are joined in the order the options are listed, not click order. `q3_other` is sent only when "Others" is selected and the text is non-empty (trimmed, max 140).
- Submit errors of any kind except Postgres `23505` go to the Error screen; answers stay in memory and "Try again" retries. `23505` sets the local flags and shows Already responded.
- Device id and the submitted flag are stored in localStorage and a 1-year cookie, and kept in sync. `fp_hash` is SHA-256 of UA, screen size, timezone, language and platform (with a non-crypto fallback on insecure origins); it never blocks.
- Audio: one shared `AudioContext` created on the Start tap; marimba-style loop synthesized from sine partials (F major pentatonic melody, soft bass, light shaker; music volume ~0.12, gentle low-pass) scheduled with look-ahead on the audio clock; the context is suspended when the tab is hidden. Mute is persisted (`tortu_muted`) and respected on later visits.
- Share card: rendered at 1080x1350 and scaled with a CSS transform; the PNG is pre-rendered after mount so Web Share still runs inside the tap gesture. Fallback is a PNG download. The Already screen shares a generic invite link (no card, since answers are not kept).
- Snack Catch rounds are 30 seconds (the brief said 15; changed on request). Fast food (burger, fries, pizza) scores +1 like other snacks, but Tortu comments in a speech bubble, with lines that escalate the more it eats; oil costs 1 point and Tortu reacts too.
- The thank-you screen is locked to one screen height (no scrolling): the personality card scales to the space left between the header and the share buttons.
- The game score can't go below 0. Game state is kept in a ref and drawn on canvas; React only updates score/time. Leaving the game returns to Thanks, which replays the celebration sound.
- Edge Function: the same `x-webhook-secret` check applies to resync requests. Rows that fail get `sync_error` set and the function returns 500 so the webhook retries.
- Apps Script: column A also gets a display number format (`dd/MM/yyyy HH:mm:ss`) while keeping a real Date value.
- `vercel.json` omitted deliberately (no SPA routes).

## Credits

Illustrations: Vecteezy.
