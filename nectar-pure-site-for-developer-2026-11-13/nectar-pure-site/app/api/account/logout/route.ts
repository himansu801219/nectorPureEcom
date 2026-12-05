import type { NextRequest } from "next/server";
import { clearSessionCookie, endSession } from "@/lib/account";
import { guardPost, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "account-logout", 20, 60_000);
  if (guard.error) return guard.error;

  await endSession(req).catch((err: Error) => console.error("[account/logout]", err.message));
  const res = json({ ok: true });
  clearSessionCookie(res);
  return res;
}
