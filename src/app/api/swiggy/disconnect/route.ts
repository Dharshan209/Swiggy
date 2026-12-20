import { clearAll } from "@/lib/swiggy/oauth";
import { fail, ok, signedIn } from "../_lib";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await signedIn())) return fail("Please sign in to continue", 401);
  await clearAll();
  return ok({ ok: true });
}
