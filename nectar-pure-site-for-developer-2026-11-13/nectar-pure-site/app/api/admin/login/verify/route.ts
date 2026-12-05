import type { NextRequest } from "next/server";
import { verifyLoginCode } from "@/lib/account";
import { audit } from "@/lib/admin/audit";
import { createAdminSession, isAdminEmail, setAdminCookie } from "@/lib/admin/auth";
import { features } from "@/lib/env";
import { clientIp, fail, guardPost, json } from "@/lib/http";
import { loginCodeSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!features.admin) return fail("Not found", 404);
  const guard = await guardPost(req, "admin-verify", 10, 10 * 60_000);
  if (guard.error) return guard.error;

  const parsed = loginCodeSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Enter the 6-digit code", 422);
  const { email, code } = parsed.data;
  const ip = clientIp(req);

  try {
    // Same message for every failure, so none can be told apart.
    if (!isAdminEmail(email) || !(await verifyLoginCode(email, code))) {
      await audit(email, "login_failed", null, { ip });
      return fail("That code is wrong or has expired. Check it or ask for a new one.", 400);
    }
    const token = await createAdminSession(email, ip, req.headers.get("user-agent") ?? "");
    await audit(email, "login", null, { ip });
    const res = json({ ok: true });
    setAdminCookie(res, token);
    return res;
  } catch (err) {
    console.error("[admin/verify]", (err as Error).message);
    return fail("Couldn't sign you in. Please try again.", 502);
  }
}
