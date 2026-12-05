import { randomUUID } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { accountForOrder, customerFromRequest } from "@/lib/account";
import { features } from "@/lib/env";
import { guardPost, json, fail } from "@/lib/http";
import { priceOrder } from "@/lib/order-request";
import { createOrder, getOrder, markFailed, markPaid, TEST_PAYMENT_PREFIX } from "@/lib/orders";
import { afterPayment } from "@/lib/after-payment";
import { orderIdSchema } from "@/lib/validation";
import { checkStock } from "@/lib/inventory";

export const runtime = "nodejs";

const resultSchema = z.object({ orderId: orderIdSchema, paid: z.boolean() });

// Stand-in for Razorpay so a whole order can be tried on your own computer.
// It doesn't exist on the live site, or once Razorpay keys are added (see features.testPayments).
export async function POST(req: NextRequest) {
  if (!features.testPayments) return fail("Not found", 404);

  const guard = await guardPost(req, "test-payment", 30, 60_000);
  if (guard.error) return guard.error;

  try {
    const result = resultSchema.safeParse(guard.body);
    if (result.success) {
      const order = await getOrder(result.data.orderId);
      // Anything that went through real Razorpay is off limits here.
      if (!order || order.razorpay_order_id) return fail("Order not found", 404);

      if (!result.data.paid) {
        await markFailed(order.id);
        return json({ ok: true, orderId: order.id, total: order.total });
      }
      const paymentId = `${TEST_PAYMENT_PREFIX}${randomUUID().slice(0, 12)}`;
      if (await markPaid(order.id, paymentId)) {
        after(() => afterPayment({ ...order, payment_status: "paid", razorpay_payment_id: paymentId }));
      }
      return json({ ok: true, orderId: order.id, total: order.total });
    }

    const priced = priceOrder(guard.body);
    if (priced.error) return priced.error;

    const stockCheck = await checkStock(priced.totals.pouches);
    if (!stockCheck.ok) {
      return fail(stockCheck.error || "Requested quantity is not available in stock.", 409);
    }

    if (features.accounts) {
      const customer = await customerFromRequest(req);
      if (!customer) {
        return fail("Please sign in to your account to place an order.", 401);
      }
    }

    const who = await accountForOrder(req, priced.data.customer);
    const order = await createOrder({ customer: who.customer, customerId: who.customerId, totals: priced.totals });
    return json({ ok: true, orderId: order.id, total: order.total });
  } catch (err) {
    console.error("[test-payment]", (err as Error).message);
    return fail("Couldn't start the test payment. Please try again.", 502);
  }
}
