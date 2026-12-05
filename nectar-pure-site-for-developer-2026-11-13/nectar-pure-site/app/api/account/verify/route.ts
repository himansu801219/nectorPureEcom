import type { NextRequest } from "next/server";
import { createSession, findOrCreateCustomer, publicCustomer, setSessionCookie, verifyLoginCode } from "@/lib/account";
import { features } from "@/lib/env";
import { guardPost, json, fail } from "@/lib/http";
import { loginCodeSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!features.accounts) return fail("Accounts aren't available right now.", 503);

  const guard = await guardPost(req, "account-verify", 15, 10 * 60_000);
  if (guard.error) return guard.error;

  const parsed = loginCodeSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Enter the 6-digit code", 422);

  try {
    // One message for wrong, expired, used up and never requested, so none of them can be told apart.
    if (!(await verifyLoginCode(parsed.data.email, parsed.data.code))) return fail("That code is wrong or has expired. Check it or ask for a new one.", 400);

    const customer = await findOrCreateCustomer(parsed.data.email);
    const res = json({ ok: true, customer: publicCustomer(customer) });
    setSessionCookie(res, await createSession(customer.id));
    return res;
  } catch (err) {
    console.error("[account/verify]", (err as Error).message);
    return fail("Couldn't sign you in. Please try again.", 502);
  }
}
