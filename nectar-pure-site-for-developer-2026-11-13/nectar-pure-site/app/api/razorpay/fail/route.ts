import type { NextRequest } from "next/server";
import { guardPost, json, fail } from "@/lib/http";
import { failSchema } from "@/lib/validation";
import { getOrder, markFailed } from "@/lib/orders";

export const runtime = "nodejs";

// Called by the browser when Razorpay reports a failed payment and the shopper
// closes the checkout. Only a still-pending order whose Razorpay order ID
// matches can be marked failed; a paid order is never touched.
export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "rzp-fail", 10, 60_000);
  if (guard.error) return guard.error;
  const parsed = failSchema.safeParse(guard.body);
  if (!parsed.success) return fail("Invalid request", 400);

  try {
    const order = await getOrder(parsed.data.orderId);
    if (order && order.razorpay_order_id === parsed.data.razorpay_order_id) await markFailed(order.id);
    return json({ ok: true });
  } catch (err) {
    console.error("[razorpay/fail]", (err as Error).message);
    return json({ ok: true });
  }
}
