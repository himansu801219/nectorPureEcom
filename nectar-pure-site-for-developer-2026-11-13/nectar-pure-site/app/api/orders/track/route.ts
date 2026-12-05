import type { NextRequest } from "next/server";
import { guardPost, json, fail } from "@/lib/http";
import { trackSchema } from "@/lib/validation";
import { findForTracking } from "@/lib/orders";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // Tight limit: order ID + phone pairs must not be brute-forceable.
  const guard = await guardPost(req, "track", 20, 5 * 60_000);
  if (guard.error) return guard.error;

  const parsed = trackSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Please check the order ID and mobile number.", 422);

  try {
    const order = await findForTracking(parsed.data.orderId, parsed.data.phone);
    if (!order) return fail("not_found", 404);
    return json({ ok: true, order });
  } catch (err) {
    console.error("[orders/track]", (err as Error).message);
    return fail("Tracking is temporarily unavailable.", 503);
  }
}
