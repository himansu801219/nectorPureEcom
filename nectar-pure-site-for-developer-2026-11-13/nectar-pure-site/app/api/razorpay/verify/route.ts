import { after, type NextRequest } from "next/server";
import { guardPost, json, fail } from "@/lib/http";
import { verifySchema } from "@/lib/validation";
import { getOrder, markPaid } from "@/lib/orders";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { afterPayment } from "@/lib/after-payment";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "rzp-verify", 20, 60_000);
  if (guard.error) return guard.error;

  const parsed = verifySchema.safeParse(guard.body);
  if (!parsed.success) return fail("Invalid payment details", 400);
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  try {
    const order = await getOrder(orderId);
    // The Razorpay order must be the one we created for this order ID.
    if (!order || order.razorpay_order_id !== razorpay_order_id) {
      return fail("Payment could not be verified", 400);
    }
    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return fail("Payment could not be verified", 400);
    }

    const transitioned = await markPaid(order.id, razorpay_payment_id);
    if (transitioned) {
      after(() => afterPayment({ ...order, payment_status: "paid", razorpay_payment_id }));
    }
    return json({ ok: true, orderId: order.id, total: order.total });
  } catch (err) {
    console.error("[razorpay/verify]", (err as Error).message);
    return fail("Couldn't confirm the payment yet. If money was debited, your order will update automatically.", 502);
  }
}
