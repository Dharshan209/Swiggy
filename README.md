# Swiggy FlatMeals — prototype

Prototype for **Swiggy Food for Thought 2.0**: a new Swiggy section for **college students living in flats** who struggle with daily food.

- **Monthly subscription:** lunch (1:00 PM) + dinner (8:30 PM) every day — **Veg ₹7,500 / Non-veg ₹8,500** for 60 meals. Skip any meal up to **2 hours before** delivery; skipped meals become **credit** on next month's plan (credit expires 15 days after the month ends). No pausing.
- **Custom plan:** pick dishes from real Swiggy restaurants (via **Swiggy MCP**) for **one day or a week**; pay only for what you pick.
- **Veg / Non-veg modes** everywhere (enforced in the database too).
- **Kitchen / ops dashboard:** meals to cook per slot, cancellations, revenue, credit liability, weekly menu planner (dishes from Swiggy restaurant menus), subscribers.
- **Explore:** Instamart flat essentials, Dineout with flatmates, Scenes events, student coupons — all through Swiggy MCP.

Payments are **simulated**. Not an official Swiggy product.

## Demo accounts

On the login page use **Try a demo account → Student / Kitchen** (password for both: `FlatMeals@2026`):

| Account | Email | What you see |
|---|---|---|
| Student | `student.demo@flatmeals.test` | Active non-veg plan (day 13 of 30), skipped meals, last month's credit applied, a custom order |
| Kitchen | `kitchen.demo@flatmeals.test` | Ops dashboard with 25 subscribers and a 4-week menu |

Real users create an account with email + password (turn off "Confirm email" in Supabase → Authentication → Sign In / Providers → Email so sign-up logs in instantly). Demo data can be reset by re-running `supabase/seed/demo_data.sql`.

## Run locally

```bash
cp .env.example .env.local   # fill NEXT_PUBLIC_SUPABASE_ANON_KEY and SWIGGY_TOKEN_SECRET
npm install
npm run dev                  # http://localhost:3000
```

### Swiggy MCP: mock vs live
- `SWIGGY_MCP_MODE=mock` (default): realistic Bengaluru demo data, works anywhere (use this on Vercel).
- `SWIGGY_MCP_MODE=live`: calls the real Swiggy MCP servers (Food, Instamart, Dineout, Scenes). Swiggy only allows sign-in redirects to **http://localhost**, so live mode works when running locally. Go to **Profile → Connect Swiggy**, sign in with your Swiggy phone number + OTP. See `src/lib/swiggy/README.md` and `docs/swiggy-mcp-notes.md`.
- The app never places real Swiggy orders (no `place_food_order` / `checkout` / `book_table`).

### Supabase
- Schema + business logic (RPCs, credits, cancellation deadlines): `supabase/migrations/001_flatmeals.sql` (already applied to the project).
- Auth → URL configuration: Site URL `http://localhost:3000` (or your Vercel URL) and redirect URLs `http://localhost:3000/**`, `https://<your-vercel-domain>/**`.
- The built-in email sender is rate-limited; configure custom SMTP (e.g. Resend) before demos, or use the demo accounts.

## Deploy (Vercel)
Import the repo, set env vars from `.env.example` (`SWIGGY_MCP_MODE=mock`, a long random `SWIGGY_TOKEN_SECRET`), deploy, then add the Vercel URL to Supabase redirect URLs.

## Code map
- `src/app/(app)/…` signed-in screens: `home`, `plans` (+ `subscription`, `custom`), `meals`, `credits`, `explore`, `profile`, `track`, `kitchen/*`
- `src/lib/swiggy/` Swiggy MCP gateway (live OAuth 2.1 + PKCE client, mock data), `src/app/api/swiggy/*` routes
- `src/lib/supabase/` clients, `src/proxy.ts` session + route protection
- `SPEC.md` full product/engineering spec
