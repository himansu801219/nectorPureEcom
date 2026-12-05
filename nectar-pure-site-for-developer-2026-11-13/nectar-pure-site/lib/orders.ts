import "server-only";
import { randomInt } from "node:crypto";
import { env } from "./env";
import { supabaseAdmin } from "./supabase";
import type { PricedLine, Totals } from "./products";
import type { CustomerInput } from "./validation";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type FulfilmentStatus = "new" | "packed" | "shipped" | "delivered" | "cancelled";

export type OrderRecord = {
  id: string;
  created_at: string;
  customer_name: string;
  phone: string;
  email: string | null;
  address: {
    house: string;
    area: string;
    landmark: string;
    city: string;
    state: string;
    pincode: string;
  };
  pouches: number;
  items: PricedLine[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  fulfilment_status: FulfilmentStatus;
  tracking_url: string | null;
  shipment_id: string | null;
  awb: string | null;
  courier: string | null;
  customer_id: string | null;
  /** Private note from the admin panel. Never shown to customers. */
  admin_note?: string | null;
  /** "whatsapp" for orders added by hand in the admin panel. */
  channel?: "website" | "whatsapp";
  updated_at?: string;
};

export class StoreUnavailableError extends Error {}

/** Marks an order paid through the local test payment screen (see /api/test-payment). */
export const TEST_PAYMENT_PREFIX = "test_";
export const isTestOrder = (o: Pick<OrderRecord, "razorpay_payment_id">) => Boolean(o.razorpay_payment_id?.startsWith(TEST_PAYMENT_PREFIX));

// No look-alike characters (0/O, 1/I/L) so IDs are easy to read out on the phone.
const ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newOrderId(): string {
  let s = "NP-";
  for (let i = 0; i < 6; i++) s += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return s;
}

/* ---------- In-memory store for local development only ---------- */
const memory: Map<string, OrderRecord> =
  ((globalThis as Record<string, unknown>).__npOrders as Map<string, OrderRecord>) ?? new Map();
(globalThis as Record<string, unknown>).__npOrders = memory;

/** The local stand-in store, for the admin panel when no database is connected (development only). */
export const memoryOrders = () => memory;

export function db() {
  const sb = supabaseAdmin();
  if (sb) return sb;
  // Never silently lose real orders: production must have a database.
  if (env.isProd) throw new StoreUnavailableError("Order database is not configured");
  return null;
}

const TABLE = "orders";

export async function createOrder(input: { customer: CustomerInput; totals: Totals; customerId?: string | null }): Promise<OrderRecord> {
  const { customer, totals } = input;
  const base: Omit<OrderRecord, "id" | "created_at"> = {
    customer_name: customer.name,
    phone: customer.phone,
    email: customer.email || null,
    address: {
      house: customer.house,
      area: customer.area,
      landmark: customer.landmark,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
    },
    pouches: totals.pouches,
    items: totals.lines,
    subtotal: totals.subtotal,
    delivery_fee: totals.deliveryFee,
    total: totals.total,
    payment_status: "pending",
    razorpay_order_id: null,
    razorpay_payment_id: null,
    fulfilment_status: "new",
    tracking_url: null,
    shipment_id: null,
    awb: null,
    courier: null,
    customer_id: input.customerId ?? null,
  };

  const sb = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = newOrderId();
    if (!sb) {
      if (memory.has(id)) continue;
      const rec: OrderRecord = { id, created_at: new Date().toISOString(), ...base };
      memory.set(id, rec);
      return rec;
    }
    const { data, error } = await sb.from(TABLE).insert({ id, ...base }).select().single();
    if (!error) return data as OrderRecord;
    if (error.code !== "23505") throw new Error(`createOrder failed: ${error.message}`);
  }
  throw new Error("createOrder: could not allocate a unique order id");
}

export async function getOrder(id: string): Promise<OrderRecord | null> {
  const sb = db();
  if (!sb) return memory.get(id) ?? null;
  const { data, error } = await sb.from(TABLE).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`getOrder failed: ${error.message}`);
  return (data as OrderRecord) ?? null;
}

export async function getOrderByRazorpayId(razorpayOrderId: string): Promise<OrderRecord | null> {
  const sb = db();
  if (!sb) return [...memory.values()].find((o) => o.razorpay_order_id === razorpayOrderId) ?? null;
  const { data, error } = await sb.from(TABLE).select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  if (error) throw new Error(`getOrderByRazorpayId failed: ${error.message}`);
  return (data as OrderRecord) ?? null;
}

async function patch(id: string, changes: Partial<OrderRecord>): Promise<void> {
  const sb = db();
  if (!sb) {
    const o = memory.get(id);
    if (o) Object.assign(o, changes);
    return;
  }
  const { error } = await sb.from(TABLE).update(changes).eq("id", id);
  if (error) throw new Error(`Updating order failed: ${error.message}`);
}

export const attachRazorpayOrder = (id: string, razorpayOrderId: string) => patch(id, { razorpay_order_id: razorpayOrderId });

export const attachShipment = (id: string, s: { shipment_id: string; awb: string | null; courier: string | null; tracking_url: string | null }) =>
  patch(id, s);

/** Moves a shipped order forward from the delivery partner's updates. */
export async function updateDeliveryStatus(
  match: { awb?: string; orderId?: string },
  status: FulfilmentStatus,
  trackingUrl?: string,
  extra?: { awb?: string; courier?: string },
): Promise<boolean> {
  const changes: Partial<OrderRecord> = {
    fulfilment_status: status,
    ...(trackingUrl ? { tracking_url: trackingUrl } : {}),
    ...(extra?.awb ? { awb: extra.awb } : {}),
    ...(extra?.courier ? { courier: extra.courier } : {}),
  };
  const sb = db();
  if (!sb) {
    const o = [...memory.values()].find((m) => (match.orderId && m.id === match.orderId) || (match.awb && m.awb === match.awb));
    if (!o) return false;
    Object.assign(o, changes);
    return true;
  }
  let q = sb.from(TABLE).update(changes);
  q = match.orderId ? q.eq("id", match.orderId) : q.eq("awb", match.awb ?? "");
  const { data, error } = await q.select("id");
  if (error) throw new Error(`updateDeliveryStatus failed: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

/**
 * Moves an order to "paid". Conditional on its current state so the verify
 * route and the webhook can both run without double-processing.
 * Returns true only for the call that actually made the transition.
 */
export async function markPaid(id: string, paymentId: string): Promise<boolean> {
  const sb = db();
  if (!sb) {
    const o = memory.get(id);
    if (!o || !["pending", "failed"].includes(o.payment_status)) return false;
    o.payment_status = "paid";
    o.razorpay_payment_id = paymentId;
    return true;
  }
  const { data, error } = await sb
    .from(TABLE)
    .update({ payment_status: "paid", razorpay_payment_id: paymentId })
    .eq("id", id)
    .in("payment_status", ["pending", "failed"])
    .select("id");
  if (error) throw new Error(`markPaid failed: ${error.message}`);
  return (data?.length ?? 0) === 1;
}

/** Marks a still-pending order as failed. Never downgrades a paid order. */
export async function markFailed(id: string): Promise<boolean> {
  const sb = db();
  if (!sb) {
    const o = memory.get(id);
    if (!o || o.payment_status !== "pending") return false;
    o.payment_status = "failed";
    return true;
  }
  const { data, error } = await sb
    .from(TABLE)
    .update({ payment_status: "failed" })
    .eq("id", id)
    .eq("payment_status", "pending")
    .select("id");
  if (error) throw new Error(`markFailed failed: ${error.message}`);
  return (data?.length ?? 0) === 1;
}

export type TrackingView = {
  id: string;
  createdAt: string;
  paymentStatus: PaymentStatus;
  fulfilmentStatus: FulfilmentStatus;
  trackingUrl: string | null;
  courier: string | null;
  total: number;
  items: { name: string; qty: number }[];
};

/** Looks an order up only when both the ID and the phone number match. */
export async function findForTracking(id: string, phone: string): Promise<TrackingView | null> {
  const sb = db();
  let o: OrderRecord | null = null;
  if (!sb) {
    const m = memory.get(id);
    o = m && m.phone === phone ? m : null;
  } else {
    const { data, error } = await sb.from(TABLE).select("*").eq("id", id).eq("phone", phone).maybeSingle();
    if (error) throw new Error(`findForTracking failed: ${error.message}`);
    o = (data as OrderRecord) ?? null;
  }
  return o ? toTrackingView(o) : null;
}

function toTrackingView(o: OrderRecord): TrackingView {
  // Only expose an http(s) tracking link — never a javascript: or data: URL.
  const trackingUrl = o.tracking_url && /^https:\/\//i.test(o.tracking_url) ? o.tracking_url : null;
  return {
    id: o.id,
    createdAt: o.created_at,
    paymentStatus: o.payment_status,
    fulfilmentStatus: o.fulfilment_status,
    trackingUrl,
    courier: o.courier,
    total: o.total,
    items: o.items.map((l) => ({ name: l.name, qty: l.qty })),
  };
}

/** A signed-in customer's own orders, newest first. Unfinished payments are left out. */
export async function findOrdersForCustomer(customerId: string): Promise<TrackingView[]> {
  const sb = db();
  const visible: PaymentStatus[] = ["paid", "refunded"];
  if (!sb) {
    return [...memory.values()]
      .filter((o) => o.customer_id === customerId && visible.includes(o.payment_status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 50)
      .map(toTrackingView);
  }
  const { data, error } = await sb.from(TABLE).select("*").eq("customer_id", customerId).in("payment_status", visible).order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error(`findOrdersForCustomer failed: ${error.message}`);
  return (data as OrderRecord[]).map(toTrackingView);
}

/** Separates orders from a deleted account. The orders stay, because tax law requires keeping them. */
export async function unlinkCustomerOrders(customerId: string): Promise<void> {
  const sb = db();
  if (!sb) {
    for (const o of memory.values()) if (o.customer_id === customerId) o.customer_id = null;
    return;
  }
  const { error } = await sb.from(TABLE).update({ customer_id: null }).eq("customer_id", customerId);
  if (error) throw new Error(`unlinkCustomerOrders failed: ${error.message}`);
}
