import type { NextRequest } from "next/server";
import { audit } from "@/lib/admin/audit";
import { clearAdminCookie, endAdminSession, endAllAdminSessions } from "@/lib/admin/auth";
import { adminPost } from "@/lib/admin/guard";
import { json } from "@/lib/http";

export const runtime = "nodejs";

// Body: { everywhere?: true } signs this admin out on every device.
export async function POST(req: NextRequest) {
  const g = await adminPost(req);
  if (g.error) {
    // Even without a valid session, always clear the cookie.
    const res = json({ ok: true });
    clearAdminCookie(res);
    return res;
  }
  const everywhere = (g.body as { everywhere?: unknown })?.everywhere === true;
  if (everywhere) await endAllAdminSessions(g.admin.email);
  else await endAdminSession(req);
  await audit(g.admin.email, everywhere ? "logout_everywhere" : "logout");
  const res = json({ ok: true });
  clearAdminCookie(res);
  return res;
}
