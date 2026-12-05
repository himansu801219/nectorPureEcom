import type { NextRequest } from "next/server";
import { accountForOrder, customerFromRequest } from "@/lib/account";
import { env, features } from "@/lib/env";
import { guardPost, json, fail } from "@/lib/http";
import { priceOrder } from "@/lib/order-request";
import { createOrder, attachRazorpayOrder, markFailed, StoreUnavailableError } from "@/lib/orders";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";
import { checkStock } from "@/lib/inventory";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "rzp-order", 15, 60_000);
  if (guard.error) return guard.error;

  if (!features.onlinePayments) {
    return fail("Online payment isn't available right now. Please order on WhatsApp.", 503);
  }

  if (features.accounts) {
    const customer = await customerFromRequest(req);
    if (!customer) {
      return fail("Please sign in to your account to place an order.", 401);
    }
  }

  const priced = priceOrder(guard.body);
  if (priced.error) return priced.error;
  const { data, totals } = priced;

  const stockCheck = await checkStock(totals.pouches);
  if (!stockCheck.ok) {
    return fail(stockCheck.error || "Requested quantity is not available in stock.", 409);
  }

  let orderId: string | null = null;
  try {
    const who = await accountForOrder(req, data.customer);
    const order = await createOrder({ customer: who.customer, customerId: who.customerId, totals });
    orderId = order.id;

    const rzp = await createRazorpayOrder({
      amountPaise: totals.total * 100,
      receipt: order.id,
      notes: { order_id: order.id },
    });
    if (rzp.amount !== totals.total * 100) throw new Error("Razorpay amount mismatch");
    await attachRazorpayOrder(order.id, rzp.id);

    return json({
      ok: true,
      orderId: order.id,
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      currency: "INR",
      keyId: env.razorpayKeyId,
      prefill: {
        name: data.customer.name,
        contact: `+91${data.customer.phone}`,
        email: who.customer.email || undefined,
      },
    });
  } catch (err) {
    if (orderId) await markFailed(orderId).catch(() => undefined);
    if (err instanceof StoreUnavailableError) return fail("Ordering is temporarily unavailable.", 503);
    if (err instanceof RazorpayError) {
      console.error("[razorpay/order]", err.message);
      if (err.status === 401) return fail("Payment gateway authentication failed.", 401);
      if (err.status === 400) return fail(err.message, 400);
      return fail("Couldn't start the payment. Please try again.", 500);
    }
    console.error("[razorpay/order]", (err as Error).message);
    return fail("Couldn't start the payment. Please try again.", 500);
  }
}
