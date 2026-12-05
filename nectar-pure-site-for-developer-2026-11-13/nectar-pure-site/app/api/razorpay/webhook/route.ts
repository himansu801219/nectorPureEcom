import type { NextRequest } from "next/server";
import { json, fail } from "@/lib/http";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { getOrderByRazorpayId, markPaid, markFailed } from "@/lib/orders";
import { afterPayment } from "@/lib/after-payment";

export const runtime = "nodejs";

type PaymentEntity = { id?: string; order_id?: string; amount?: number; currency?: string; status?: string };
type WebhookEvent = { event?: string; payload?: { payment?: { entity?: PaymentEntity } } };

// Razorpay → server. Keeps orders correct even if the shopper closes the
// browser before /verify runs. Configure in Razorpay Dashboard → Webhooks with
// events payment.captured, payment.failed and order.paid.
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 200_000) return fail("Payload too large", 413);

  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return fail("Invalid signature", 401);
  }

  let evt: WebhookEvent;
  try {
    evt = JSON.parse(raw) as WebhookEvent;
  } catch {
    return fail("Invalid JSON", 400);
  }

  const payment = evt.payload?.payment?.entity;
  if (!payment?.order_id || !payment.id) return json({ ok: true, ignored: true });

  try {
    const order = await getOrderByRazorpayId(payment.order_id);
    if (!order) return json({ ok: true, ignored: true });

    if (evt.event === "payment.captured" || evt.event === "order.paid") {
      if (payment.amount !== order.total * 100 || payment.currency !== "INR") {
        console.error(`[webhook] amount mismatch on ${order.id}: got ${payment.amount} ${payment.currency}`);
        return json({ ok: true, flagged: true });
      }
      const transitioned = await markPaid(order.id, payment.id);
      if (transitioned) await afterPayment({ ...order, payment_status: "paid", razorpay_payment_id: payment.id });
    } else if (evt.event === "payment.failed") {
      await markFailed(order.id);
    }
    return json({ ok: true });
  } catch (err) {
    console.error("[webhook]", (err as Error).message);
    // 5xx makes Razorpay retry later.
    return fail("Temporary error", 500);
  }
}
