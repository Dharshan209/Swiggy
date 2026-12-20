import { getSwiggyStatus } from "@/lib/swiggy";
import { fail, ok, signedIn } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await signedIn())) return fail("Please sign in to continue", 401);
  return ok(await getSwiggyStatus());
}
