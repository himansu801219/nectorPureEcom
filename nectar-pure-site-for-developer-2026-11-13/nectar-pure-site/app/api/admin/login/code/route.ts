import type { NextRequest } from "next/server";
import { createLoginCode } from "@/lib/account";
import { audit } from "@/lib/admin/audit";
import { isAdminEmail } from "@/lib/admin/auth";
import { sendLoginCode } from "@/lib/email";
import { env, features } from "@/lib/env";
import { clientIp, fail, guardPost, json } from "@/lib/http";
import { tokenFrom, verifyTurnstile } from "@/lib/turnstile";
import { loginEmailSchema } from "@/lib/validation";

export const runtime = "nodejs";

// Sends an admin sign-in code. The answer is the same whether or not the email is an admin,
// so nobody can use this page to find out who runs the shop.
export async function POST(req: NextRequest) {
  if (!features.admin) return fail("Not found", 404);
  const guard = await guardPost(req, "admin-code", 5, 10 * 60_000);
  if (guard.error) return guard.error;
  if (!(await verifyTurnstile(tokenFrom(guard.body), clientIp(req)))) return fail("Please confirm you're human and try again.", 403);

  const parsed = loginEmailSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Enter a valid email address", 422);
  const email = parsed.data.email;

  if (!isAdminEmail(email)) {
    await audit(email, "login_refused", null, { reason: "not an admin email", ip: clientIp(req) });
    return json({ ok: true });
  }
  try {
    const made = await createLoginCode(email);
    if (made.limited) return fail("Please wait a minute before asking for another code.", 429);
    if (!features.email) return json({ ok: true, ...(env.isProd ? {} : { devCode: made.code }) });
    const sent = await sendLoginCode(email, made.code);
    if (!sent) {
      if (!env.isProd) {
        console.warn(`[admin/code] Email delivery failed for ${email}. Displaying code on screen for local testing.`);
        return json({ ok: true, devCode: made.code });
      }
      return fail("Couldn't send the code. Please try again.", 502);
    }
    return json({ ok: true });
  } catch (err) {
    console.error("[admin/code]", (err as Error).message);
    return fail("Couldn't send the code. Please try again.", 502);
  }
}
