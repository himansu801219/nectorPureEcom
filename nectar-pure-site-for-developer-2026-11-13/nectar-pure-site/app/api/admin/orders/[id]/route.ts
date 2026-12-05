import { randomUUID } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/admin/audit";
import { MANUAL_PREFIX, updateOrder } from "@/lib/admin/data";
import { adminPost } from "@/lib/admin/guard";
import { afterPayment } from "@/lib/after-payment";
import { sendFulfilmentEmail } from "@/lib/email";
import { fail, json } from "@/lib/http";
import { getOrder } from "@/lib/orders";
import { orderIdSchema } from "@/lib/validation";
import { deductStock, restoreStock } from "@/lib/inventory";

export const runtime = "nodejs";

const SAFE = /^[^<>{}\u0000-\u001F\u007F]*$/;

const actionSchema = z.discriminatedUnion("action", [
  // Packing and delivery progress. Optional courier details.
  z.object({
    action: z.literal("fulfilment"),
    status: z.enum(["new", "packed", "shipped", "delivered", "cancelled"]),
    trackingUrl: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/[^\s<>"']+$/i.test(v), "Tracking link must start with https://").optional(),
    courier: z.string().trim().max(60).regex(SAFE).optional(),
    awb: z.string().trim().max(40).regex(/^[A-Za-z0-9-]*$/, "Use letters, numbers and - only").optional(),
  }),
  // Private note, never shown to the customer.
  // Line breaks are fine; other control characters are not. (Pages escape all text anyway.)
  z.object({ action: z.literal("note"), note: z.string().max(2000, "Keep the note under 2000 characters").regex(/^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/, "Remove special characters") }),
  // Records a refund that was made in the Razorpay dashboard (this does not move money).
  z.object({ action: z.literal("refunded") }),
  // Payment received outside the website (UPI/cash for a WhatsApp order). Only for orders that never went through Razorpay.
  z.object({ action: z.literal("paid"), method: z.enum(["upi", "cash", "bank", "other"]), runAfterPayment: z.boolean().default(false) }),
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await adminPost(req);
  if (g.error) return g.error;

  const id = orderIdSchema.safeParse((await params).id);
  if (!id.success) return fail("Order not found", 404);
  const parsed = actionSchema.safeParse(g.body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.", 422);
  const a = parsed.data;

  try {
    const order = await getOrder(id.data);
    if (!order) return fail("Order not found", 404);

    switch (a.action) {
      case "fulfilment": {
        // Unpaid orders can only be cancelled, never packed or shipped.
        const needsPaid = a.status !== "cancelled" && a.status !== "new";
        const changes = {
          fulfilment_status: a.status,
          ...(a.trackingUrl !== undefined ? { tracking_url: a.trackingUrl || null } : {}),
          ...(a.courier !== undefined ? { courier: a.courier || null } : {}),
          ...(a.awb !== undefined ? { awb: a.awb || null } : {}),
        };
        const ok = await updateOrder(order.id, changes, needsPaid ? { pay: ["paid"] } : {});
        if (!ok) return fail("Only paid orders can be packed, shipped or delivered.", 409);
        if (a.status === "cancelled" && order.payment_status === "paid") {
          await restoreStock(order.pouches, order.id, "order_cancelled", g.admin.email);
        }
        if (order.email && a.status !== order.fulfilment_status && ["packed", "shipped", "delivered", "cancelled"].includes(a.status)) {
          after(() => sendFulfilmentEmail({ ...order, ...changes }, a.status));
        }
        await audit(g.admin.email, "order_status", order.id, { from: order.fulfilment_status, to: a.status, ...changes });
        return json({ ok: true });
      }
      case "note": {
        await updateOrder(order.id, { admin_note: a.note.trim() || null });
        await audit(g.admin.email, "order_note", order.id, { length: a.note.trim().length });
        return json({ ok: true });
      }
      case "refunded": {
        const ok = await updateOrder(order.id, { payment_status: "refunded" }, { pay: ["paid"] });
        if (!ok) return fail("Only a paid order can be marked refunded.", 409);
        await restoreStock(order.pouches, order.id, "order_refunded", g.admin.email);
        await audit(g.admin.email, "order_refunded", order.id, { total: order.total });
        return json({ ok: true });
      }
      case "paid": {
        if (order.razorpay_order_id) return fail("This order was paid through Razorpay. Its payment status comes from Razorpay only.", 409);
        const paymentId = `${MANUAL_PREFIX}${a.method}_${randomUUID().slice(0, 8)}`;
        const ok = await updateOrder(order.id, { payment_status: "paid", razorpay_payment_id: paymentId }, { pay: ["pending", "failed"] });
        if (!ok) return fail("This order is already paid or refunded.", 409);
        if (a.runAfterPayment) {
          after(() => afterPayment({ ...order, payment_status: "paid", razorpay_payment_id: paymentId }));
        } else {
          await deductStock(order.pouches, order.id, "whatsapp", g.admin.email);
        }
        await audit(g.admin.email, "order_paid_manual", order.id, { method: a.method, total: order.total, afterPayment: a.runAfterPayment });
        return json({ ok: true });
      }
    }
  } catch (err) {
    console.error("[admin/order]", (err as Error).message);
    return fail("Couldn't save. Please try again.", 502);
  }
}
