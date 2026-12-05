import "server-only";
import { computeTotals, type Totals } from "./products";
import { orderRequestSchema, type OrderRequest } from "./validation";
import { fail } from "./http";
import type { NextResponse } from "next/server";

/**
 * Validates an order body and prices it from lib/products.ts. Rejects the
 * request if the total the shopper saw differs from the server's total, so a
 * tampered price in the browser can never reach the database or Razorpay.
 */
export function priceOrder(
  body: unknown,
): { data: OrderRequest; totals: Totals; error?: never } | { error: NextResponse; data?: never; totals?: never } {
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    return { error: fail("Please check your details and try again.", 422, { fields }) };
  }

  const totals = computeTotals(parsed.data.pouches);
  if (totals.lines.length === 0 || totals.total <= 0) return { error: fail("Your cart is empty", 422) };

  if (totals.total !== parsed.data.clientTotal) {
    return {
      error: fail("Prices have been updated. Please review your order total and try again.", 409, {
        total: totals.total,
      }),
    };
  }
  return { data: parsed.data, totals };
}
