import type { NextRequest } from "next/server";
import { audit } from "@/lib/admin/audit";
import { adminFromRequest } from "@/lib/admin/auth";
import { exportOrders, filtersFrom, isManualOrder, istDay } from "@/lib/admin/data";
import { features } from "@/lib/env";
import { clientIp, fail } from "@/lib/http";
import { isTestOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Spreadsheet text can start a formula with = + - @ (and tab / CR). Prefixing a quote
 * stops a customer's name like "=HYPERLINK(...)" from running when opened in Excel.
 */
function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Downloads the orders that match the current filters, for accounts / GST records.
export async function GET(req: NextRequest) {
  if (!features.admin) return fail("Not found", 404);
  const admin = await adminFromRequest(req);
  if (!admin) return fail("Please sign in again.", 401);
  if (!rateLimit(`admin-export:${clientIp(req)}`, 20, 60_000).ok) return fail("Too many requests", 429);

  const f = filtersFrom(req.nextUrl.searchParams);
  const orders = await exportOrders(f);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const header = [
    "Order ID", "Date (IST)", "Time (IST)", "Customer", "Mobile", "Email", "House", "Area", "Landmark", "City", "State", "Pincode",
    "Pouches (250 g)", "Items", "Subtotal (₹)", "Delivery (₹)", "Total (₹)", "Payment", "Payment ID", "Channel",
    "Delivery status", "Courier", "AWB", "Tracking link", "Note",
  ];
  const lines = orders.map((o) =>
    [
      o.id, istDay(o.created_at), time.format(new Date(o.created_at)), o.customer_name, o.phone, o.email, o.address?.house, o.address?.area,
      o.address?.landmark, o.address?.city, o.address?.state, o.address?.pincode, o.pouches,
      (o.items ?? []).map((l) => `${l.qty} × (${l.netWeight})`).join("; "), o.subtotal, o.delivery_fee, o.total, o.payment_status,
      o.razorpay_payment_id, isManualOrder(o) ? "WhatsApp/manual" : isTestOrder(o) ? "Test" : "Website", o.fulfilment_status, o.courier, o.awb,
      o.tracking_url, o.admin_note,
    ].map(cell).join(","),
  );
  await audit(admin.email, "orders_export", null, { rows: orders.length, filters: f });

  // A BOM so Excel opens ₹ and Hindi names correctly.
  const BOM = String.fromCharCode(0xfeff);
  const csv = `${BOM}${[header.map(cell).join(","), ...lines].join("\r\n")}\r\n`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nectar-pure-orders-${istDay(Date.now())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
