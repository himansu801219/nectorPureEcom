import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

// Razorpay's REST API is called directly with fetch: it needs three calls and
// this avoids shipping the full SDK (and its dependency tree) to the server.
function authHeader() {
  return "Basic " + Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString("base64");
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

export class RazorpayError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "RazorpayError";
  }
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  if (!Number.isInteger(params.amountPaise) || params.amountPaise < 100) {
    throw new RazorpayError("Amount must be at least 100 paise (₹1).", 400);
  }
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new RazorpayError("Razorpay credentials are not configured.", 401);
  }

  const currency = (params.currency || "INR").toUpperCase();
  const res = await fetch(`${env.razorpayApi}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency,
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) {
    // Log status only — the body can echo request details.
    if (res.status === 401) {
      throw new RazorpayError("Razorpay authentication failed.", 401);
    }
    throw new RazorpayError(`Razorpay order creation failed with HTTP ${res.status}`, 500);
  }
  return (await res.json()) as RazorpayOrder;
}

function safeEqualHex(expectedHex: string, receivedHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(receivedHex)) return false;
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(receivedHex, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyPaymentSignature(razorpayOrderId: string, paymentId: string, signature: string): boolean {
  if (!env.razorpayKeySecret) return false;
  const expected = createHmac("sha256", env.razorpayKeySecret).update(`${razorpayOrderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw request body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!env.razorpayWebhookSecret || !signature) return false;
  const expected = createHmac("sha256", env.razorpayWebhookSecret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
