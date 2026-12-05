import type { NextRequest } from "next/server";
import { createLoginCode } from "@/lib/account";
import { sendLoginCode } from "@/lib/email";
import { env, features } from "@/lib/env";
import { clientIp, guardPost, json, fail } from "@/lib/http";
import { tokenFrom, verifyTurnstile } from "@/lib/turnstile";
import { loginEmailSchema } from "@/lib/validation";

export const runtime = "nodejs";

// Emails a sign-in code. The reply is the same whether or not the email already has an account.
export async function POST(req: NextRequest) {
  if (!features.accounts) return fail("Accounts aren't available right now.", 503);

  const guard = await guardPost(req, "account-code", env.isProd ? 5 : 60, 10 * 60_000);
  if (guard.error) return guard.error;
  if (!(await verifyTurnstile(tokenFrom(guard.body), clientIp(req)))) return fail("Please confirm you're human and try again.", 403);

  const parsed = loginEmailSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Enter a valid email address", 422);

  try {
    const made = await createLoginCode(parsed.data.email);
    if (made.limited) return fail("Please wait a moment before asking for another code.", 429);

    if (!features.email) {
      // Local development with no email service: show the code on screen. Never on the live site.
      return json({ ok: true, ...(env.isProd ? {} : { devCode: made.code }) });
    }
    const sent = await sendLoginCode(parsed.data.email, made.code);
    if (!sent) {
      if (!env.isProd) {
        console.warn(`[account/code] Email delivery failed for ${parsed.data.email}. Displaying code on screen for local testing.`);
        return json({ ok: true, devCode: made.code });
      }
      return fail("Couldn't send the code. Please try again.", 502);
    }
    return json({ ok: true });
  } catch (err) {
    console.error("[account/code]", (err as Error).message);
    return fail("Couldn't send the code. Please try again.", 502);
  }
}
