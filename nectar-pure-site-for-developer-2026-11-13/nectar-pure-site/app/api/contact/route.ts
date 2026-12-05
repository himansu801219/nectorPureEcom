import type { NextRequest } from "next/server";
import { clientIp, guardPost, json, fail } from "@/lib/http";
import { tokenFrom, verifyTurnstile } from "@/lib/turnstile";
import { contactSchema } from "@/lib/validation";
import { sendContactEmail } from "@/lib/email";
import { saveContactMessage } from "@/lib/messages";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "contact", 3, 10 * 60_000);
  if (guard.error) return guard.error;

  // Bots fill the hidden "website" field — pretend success and drop it.
  const body = guard.body as Record<string, unknown>;
  if (typeof body?.website === "string" && body.website.length > 0) return json({ ok: true });
  if (!(await verifyTurnstile(tokenFrom(body), clientIp(req)))) return fail("Please confirm you're human and try again.", 403);

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return fail("Please check the form.", 422, {
      fields: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }

  // Kept for the admin panel (Messages) and emailed to the owner. Either one is enough.
  const [saved, sent] = await Promise.all([saveContactMessage(parsed.data), sendContactEmail(parsed.data)]);
  return saved || sent ? json({ ok: true }) : fail("Messaging is temporarily unavailable.", 503);
}
