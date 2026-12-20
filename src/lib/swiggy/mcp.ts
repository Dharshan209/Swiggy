import "server-only";
import { SwiggyAuthRequired } from "./types";
import { baseUrl } from "./oauth";

// Minimal MCP client over Streamable HTTP (JSON-RPC 2.0). Handles JSON and SSE responses.
export type Obj = Record<string, unknown>;
export type McpService = "food" | "im" | "dineout" | "scenes";

export class SwiggyError extends Error {
  constructor(message: string, public status = 502) { super(message); this.name = "SwiggyError"; }
}

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function parseSse(text: string, id: number): Obj | null {
  let last: Obj | null = null;
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
    if (!data) continue;
    try {
      const j = JSON.parse(data) as unknown;
      if (isObj(j) && (j.id === id || last === null) && ("result" in j || "error" in j)) last = j;
    } catch { /* ignore non-JSON events */ }
  }
  return last;
}

export class McpHttp {
  private seq = 1;
  private sessions = new Map<McpService, string>();
  private initialised = new Set<McpService>();
  constructor(private token: string) {}

  private async post(service: McpService, payload: Obj, expectResponse = true): Promise<Obj | null> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    };
    const sid = this.sessions.get(service);
    if (sid) headers["Mcp-Session-Id"] = sid;
    let res: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        res = await fetch(`${baseUrl()}/${service}`, { method: "POST", headers, body: JSON.stringify(payload), cache: "no-store", signal: AbortSignal.timeout(25000) });
      } catch {
        if (attempt === 2) throw new SwiggyError("Couldn't reach Swiggy. Check your connection and try again.");
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      if ([502, 503, 504].includes(res.status) && attempt < 2) { await new Promise((r) => setTimeout(r, 500 * 2 ** attempt)); continue; }
      break;
    }
    if (!res) throw new SwiggyError("Couldn't reach Swiggy.");
    const newSid = res.headers.get("mcp-session-id");
    if (newSid) this.sessions.set(service, newSid);
    if (res.status === 401 || res.status === 419) throw new SwiggyAuthRequired();
    if (res.status === 429) throw new SwiggyError("Swiggy is busy, try again in a moment", 429);
    const text = await res.text();
    if (!expectResponse && res.ok) return null;
    let body: Obj | null = null;
    if ((res.headers.get("content-type") ?? "").includes("text/event-stream")) body = parseSse(text, Number(payload.id));
    else { try { const j = JSON.parse(text) as unknown; body = isObj(j) ? j : null; } catch { body = null; } }
    if (!res.ok && !body) throw new SwiggyError(`Swiggy returned an error (${res.status}). Please try again.`, res.status >= 500 ? 502 : res.status);
    if (!body) throw new SwiggyError("Swiggy sent a response we couldn't read.");
    return body;
  }

  private async initialize(service: McpService): Promise<void> {
    if (this.initialised.has(service)) return;
    await this.post(service, {
      jsonrpc: "2.0", id: this.seq++, method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "swiggy-flatmeals", version: "0.1.0" } },
    });
    await this.post(service, { jsonrpc: "2.0", method: "notifications/initialized" }, false).catch(() => null);
    this.initialised.add(service);
  }

  private static needsInit(err: Obj | undefined): boolean {
    const msg = String(err?.message ?? "").toLowerCase();
    return /initiali[sz]|session/.test(msg);
  }

  /** Calls a tool and returns the unwrapped data object (see notes §1 "Reading results"). */
  async call(service: McpService, name: string, args: Obj = {}): Promise<Obj> {
    const run = () => this.post(service, { jsonrpc: "2.0", id: this.seq++, method: "tools/call", params: { name, arguments: args } });
    let body = await run();
    if (body && isObj(body.error) && McpHttp.needsInit(body.error)) { await this.initialize(service); body = await run(); }
    if (!body) throw new SwiggyError("Empty response from Swiggy.");
    if (isObj(body.error)) {
      const code = Number(body.error.code);
      if (code === -32001) throw new SwiggyAuthRequired();
      const message = String(body.error.message ?? "Swiggy could not complete that");
      if (code === -32000 && /too many|rate/i.test(message)) throw new SwiggyError("Swiggy is busy, try again in a moment", 429);
      throw new SwiggyError(message, code === -32003 ? 403 : 502);
    }
    return readToolData(body.result);
  }
}

function errorMessage(p: Obj | undefined, fallback: string): string {
  const e = p?.error;
  if (typeof e === "string") return e;
  if (isObj(e) && typeof e.message === "string") return e.message;
  if (typeof p?.message === "string") return p.message;
  return fallback;
}

function readToolData(result: unknown): Obj {
  if (!isObj(result)) throw new SwiggyError("Swiggy sent an unexpected response.");
  const content = Array.isArray(result.content) ? result.content : [];
  const text = content.map((c) => (isObj(c) && typeof c.text === "string" ? c.text : "")).find(Boolean) ?? "";
  let payload: Obj | undefined = isObj(result.structuredContent) && Object.keys(result.structuredContent).length ? result.structuredContent : undefined;
  let parsedText: Obj | undefined;
  if (text) { try { const j = JSON.parse(text) as unknown; if (isObj(j)) parsedText = j; } catch { /* prose */ } }
  payload ??= parsedText;
  if (result.isError === true) throw new SwiggyError(errorMessage(payload ?? parsedText, text.slice(0, 200) || "Swiggy could not complete that"));
  if (!payload) throw new SwiggyError("Swiggy returned no data.");
  if (payload.success === false) throw new SwiggyError(errorMessage(payload, "Swiggy could not complete that"));
  return isObj(payload.data) ? { ...payload, ...payload.data } : payload;
}
