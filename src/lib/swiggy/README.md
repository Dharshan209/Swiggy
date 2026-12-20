# Swiggy gateway (`src/lib/swiggy`)

Server code calls `getSwiggy()` (returns a `SwiggyGateway`); the browser calls `/api/swiggy/*` via `client-api.ts`.

## Mock vs live
- `SWIGGY_MCP_MODE=mock` (default): `mock.ts` + `fixtures/` serve realistic Bengaluru data with 150-400 ms latency. Carts are per-user, in memory, keyed by cookie `swg_mock`. "Connect" just redirects to `/profile?swiggy=mock`; `status.connected` is always true.
- `SWIGGY_MCP_MODE=live`: `live.ts` talks to `${SWIGGY_MCP_BASE_URL}/food|im|dineout|scenes` through `mcp.ts` (JSON-RPC over Streamable HTTP; JSON or SSE replies; runs `initialize` only if the server asks). Without tokens every method throws `SwiggyAuthRequired` (routes answer 401 + `code: "SWIGGY_AUTH_REQUIRED"`).
- Never called: `place_food_order`, `checkout`, `book_table`. Payments are simulated.

## Env vars
| Var | Purpose |
|---|---|
| `SWIGGY_MCP_MODE` | `mock` (default) or `live` |
| `SWIGGY_MCP_BASE_URL` | default `https://mcp.swiggy.com` (staging: `https://mcp-staging.swiggy.com`) |
| `SWIGGY_OAUTH_REDIRECT_URI` | exact redirect URI, e.g. `http://localhost:3000/api/swiggy/callback` |
| `SWIGGY_TOKEN_SECRET` | 32+ random chars; AES-256-GCM key for cookies (required in production) |

## OAuth
OAuth 2.1 + PKCE S256 + dynamic client registration (`oauth.ts`). Cookies (all httpOnly, sameSite=lax, secure in prod): `swg_tok` (encrypted tokens), `swg_cid` (encrypted client id), `swg_pkce` (state + verifier, 10 min), `swg_addr` (default address id). The refresh token rotates; only the latest is stored, and parallel refreshes are de-duplicated in-process. On `invalid_grant` tokens are cleared.

**Live sign-in only works on `http://localhost`**: Swiggy allowlists only localhost redirect URIs until a hosted URL is approved.

## Price heuristic (`mappers.ts: toPaise`)
Swiggy docs don't state price units. Values that are integers >= 10000 are treated as already paise; everything else (e.g. 249, 249.5, "₹249") is rupees and multiplied by 100. Change that single function if live data disagrees.
