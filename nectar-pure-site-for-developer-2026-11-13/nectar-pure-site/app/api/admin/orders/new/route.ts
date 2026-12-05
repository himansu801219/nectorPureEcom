import { randomUUID } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/admin/audit";
import { MANUAL_PREFIX, updateOrder } from "@/lib/admin/data";
import { adminPost } from "@/lib/admin/guard";
import { afterPayment } from "@/lib/after-payment";
import { fail, json } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { computeTotals, LIMITS } from "@/lib/products";
import { customerSchema } from "@/lib/validation";
import { checkStock, deductStock } from "@/lib/inventory";

export const runtime = "nodejs";

// Records an order taken outside the website (WhatsApp, phone, shop), so every sale is in one place.
// Prices come from lib/products.ts, exactly as on the website.
const schema = z.object({
  customer: customerSchema,
  pouches: z.number().int().min(1).max(LIMITS.maxPouches),
  paid: z.boolean(),
  method: z.enum(["upi", "cash", "bank", "other"]).default("upi"),
  runAfterPayment: z.boolean().default(false),
  note: z.string().max(2000).regex(/^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/).optional(),
});

export async function POST(req: NextRequest) {
  const g = await adminPost(req);
  if (g.error) return g.error;
  const parsed = schema.safeParse(g.body);
  if (!parsed.success) {
    return fail("Please check the form.", 422, { fields: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }
  const d = parsed.data;
  try {
    const stockCheck = await checkStock(d.pouches);
    if (!stockCheck.ok) {
      return fail(stockCheck.error || "Requested quantity exceeds available stock.", 409);
    }
    const totals = computeTotals(d.pouches);
    const order = await createOrder({ customer: d.customer, totals });
    await updateOrder(order.id, { channel: "whatsapp", ...(d.note?.trim() ? { admin_note: d.note.trim() } : {}) });
    let current = order;
    if (d.paid) {
      const paymentId = `${MANUAL_PREFIX}${d.method}_${randomUUID().slice(0, 8)}`;
      await updateOrder(order.id, { payment_status: "paid", razorpay_payment_id: paymentId }, { pay: ["pending"] });
      current = { ...order, payment_status: "paid", razorpay_payment_id: paymentId };
      if (d.runAfterPayment) {
        after(() => afterPayment(current));
      } else {
        await deductStock(d.pouches, order.id, "whatsapp", g.admin.email);
      }
    }
    await audit(g.admin.email, "order_created_manual", order.id, { pouches: d.pouches, total: totals.total, paid: d.paid, method: d.paid ? d.method : null });
    return json({ ok: true, orderId: order.id, total: totals.total });
  } catch (err) {
    console.error("[admin/new-order]", (err as Error).message);
    return fail("Couldn't save the order. Please try again.", 502);
  }
}
