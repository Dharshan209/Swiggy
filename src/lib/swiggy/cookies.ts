import "server-only";
import { cookies } from "next/headers";
import { seal, unseal } from "./secure";

export const COOKIE = { tokens: "swg_tok", client: "swg_cid", pkce: "swg_pkce", addr: "swg_addr", mock: "swg_mock" } as const;

const base = () => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" });

export async function readSealed<T>(name: string): Promise<T | null> {
  return unseal<T>((await cookies()).get(name)?.value);
}
export async function readPlain(name: string): Promise<string | undefined> {
  return (await cookies()).get(name)?.value;
}
/** Setting cookies throws inside Server Components; that is fine, the next route handler call will retry. */
export async function writeSealed(name: string, value: unknown, maxAgeSec: number): Promise<void> {
  try { (await cookies()).set(name, seal(value), { ...base(), maxAge: maxAgeSec }); } catch { /* read-only context */ }
}
export async function writePlain(name: string, value: string, maxAgeSec: number): Promise<void> {
  try { (await cookies()).set(name, value, { ...base(), maxAge: maxAgeSec }); } catch { /* read-only context */ }
}
export async function clearCookie(name: string): Promise<void> {
  try { (await cookies()).set(name, "", { ...base(), maxAge: 0 }); } catch { /* read-only context */ }
}
