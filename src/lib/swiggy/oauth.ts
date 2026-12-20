import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { COOKIE, clearCookie, readSealed, writeSealed } from "./cookies";

// OAuth 2.1 + PKCE (S256) with dynamic client registration against the Swiggy MCP auth server.
const DAY = 86400;
export const baseUrl = () => (process.env.SWIGGY_MCP_BASE_URL ?? "https://mcp.swiggy.com").replace(/\/+$/, "");
export const redirectUri = () => process.env.SWIGGY_OAUTH_REDIRECT_URI ?? "http://localhost:3000/api/swiggy/callback";

interface Endpoints { authorization: string; token: string; registration: string }
interface Tokens { a: string; r: string; e: number } // access, refresh, access expiry (epoch ms)
interface TokenResponse { access_token?: string; refresh_token?: string; expires_in?: number | string; error?: string; error_description?: string }

let endpointsCache: { at: number; value: Endpoints } | null = null;

async function discover(): Promise<Endpoints> {
  if (endpointsCache && Date.now() - endpointsCache.at < 3600_000) return endpointsCache.value;
  const b = baseUrl();
  let value: Endpoints = { authorization: `${b}/auth/authorize`, token: `${b}/auth/token`, registration: `${b}/auth/register` };
  try {
    const res = await fetch(`${b}/.well-known/oauth-authorization-server`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const m = (await res.json()) as Record<string, unknown>;
      const s = (k: string, d: string) => (typeof m[k] === "string" && m[k] ? (m[k] as string) : d);
      value = {
        authorization: s("authorization_endpoint", value.authorization),
        token: s("token_endpoint", value.token),
        registration: s("registration_endpoint", value.registration),
      };
    }
  } catch { /* use fallbacks */ }
  endpointsCache = { at: Date.now(), value };
  return value;
}

async function ensureClientId(): Promise<string> {
  const stored = await readSealed<{ id: string; ru: string }>(COOKIE.client);
  if (stored?.id && stored.ru === redirectUri()) return stored.id;
  const ep = await discover();
  const res = await fetch(ep.registration, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_name: "Swiggy FlatMeals (student prototype)",
      redirect_uris: [redirectUri()],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "mcp:tools",
    }),
    signal: AbortSignal.timeout(10000),
  });
  const body = (await res.json().catch(() => ({}))) as { client_id?: string };
  if (!res.ok || !body.client_id) throw new Error("Could not register with Swiggy. Try again in a moment.");
  await writeSealed(COOKIE.client, { id: body.client_id, ru: redirectUri() }, 30 * DAY);
  return body.client_id;
}

const b64u = (b: Buffer) => b.toString("base64url");

/** Builds the Swiggy authorize URL and stores state + PKCE verifier in a 10-minute encrypted cookie. */
export async function buildAuthorizeUrl(): Promise<string> {
  const [ep, clientId] = [await discover(), await ensureClientId()];
  const verifier = b64u(randomBytes(32));
  const state = b64u(randomBytes(16));
  await writeSealed(COOKIE.pkce, { state, verifier }, 600);
  const u = new URL(ep.authorization);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", redirectUri());
  u.searchParams.set("code_challenge", b64u(createHash("sha256").update(verifier).digest()));
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("state", state);
  u.searchParams.set("scope", "mcp:tools");
  return u.toString();
}

async function tokenRequest(body: Record<string, string>): Promise<{ ok: boolean; status: number; data: TokenResponse }> {
  const ep = await discover();
  const res = await fetch(ep.token, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as TokenResponse };
}

function toTokens(d: TokenResponse, fallbackRefresh?: string): Tokens | null {
  if (!d.access_token) return null;
  const refresh = d.refresh_token ?? fallbackRefresh;
  if (!refresh) return null;
  const secs = Number(d.expires_in) || 5 * DAY;
  return { a: d.access_token, r: refresh, e: Date.now() + secs * 1000 };
}

/** Exchanges the authorization code (JSON body, per Swiggy docs) and stores tokens. */
export async function exchangeCode(code: string, state: string): Promise<void> {
  const pk = await readSealed<{ state: string; verifier: string }>(COOKIE.pkce);
  await clearCookie(COOKIE.pkce);
  if (!pk || pk.state !== state) throw new Error("Swiggy sign-in expired. Please try connecting again.");
  const clientId = await ensureClientId();
  const r = await tokenRequest({
    grant_type: "authorization_code", code, code_verifier: pk.verifier, redirect_uri: redirectUri(), client_id: clientId,
  });
  const t = r.ok ? toTokens(r.data) : null;
  if (!t) throw new Error(r.data.error_description ?? "Swiggy did not accept the sign-in. Please try again.");
  await writeSealed(COOKIE.tokens, t, 30 * DAY);
}

// The refresh token rotates. Parallel requests carrying the same old cookie must not each try to refresh
// (the second would hit invalid_grant and log the user out), so we dedupe in-process and remember rotations briefly.
const inflight = new Map<string, Promise<Tokens | null>>();
const rotated = new Map<string, { at: number; t: Tokens }>();

async function refresh(old: Tokens): Promise<Tokens | null> {
  const done = rotated.get(old.r);
  if (done && Date.now() - done.at < 120_000) return done.t;
  const running = inflight.get(old.r);
  if (running) return running;
  const p = (async () => {
    const clientId = (await readSealed<{ id: string }>(COOKIE.client))?.id;
    const r = await tokenRequest({ grant_type: "refresh_token", refresh_token: old.r, ...(clientId ? { client_id: clientId } : {}) });
    if (!r.ok) {
      if (r.data.error === "invalid_grant" || r.status === 400 || r.status === 401) return null;
      throw new Error("Swiggy is busy, try again in a moment");
    }
    const t = toTokens(r.data, old.r);
    if (t) rotated.set(old.r, { at: Date.now(), t });
    return t;
  })().finally(() => inflight.delete(old.r));
  inflight.set(old.r, p);
  return p;
}

/** Returns a valid access token, refreshing if needed. null = user must (re)connect. */
export async function getAccessToken(): Promise<string | null> {
  const t = await readSealed<Tokens>(COOKIE.tokens);
  if (!t) return null;
  if (t.e - Date.now() > 60_000) return t.a;
  const fresh = await refresh(t);
  if (!fresh) { await clearTokens(); return null; }
  await writeSealed(COOKIE.tokens, fresh, 30 * DAY);
  return fresh.a;
}

export async function hasTokens(): Promise<boolean> {
  return (await readSealed<Tokens>(COOKIE.tokens)) !== null;
}

export async function clearTokens(): Promise<void> {
  await clearCookie(COOKIE.tokens);
  await clearCookie(COOKIE.addr);
}

export async function clearAll(): Promise<void> {
  await clearTokens();
  await clearCookie(COOKIE.pkce);
  await clearCookie(COOKIE.client);
}
