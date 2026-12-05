import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, features, razorpayMode } from "./env";
import { SHIPPING } from "./products";
import type { FulfilmentStatus, OrderRecord } from "./orders";

// Delivery partner connection: supports NimbusPost Partner API v2 (primary) and Shiprocket (legacy fallback).
// Switches on automatically once NIMBUSPOST_API_KEY + NIMBUSPOST_API_SECRET (or SHIPROCKET_*) are set.

export type Shipment = { shipment_id: string; awb: string | null; courier: string | null; tracking_url: string | null };

/* ---------- NimbusPost Partner API v2 (https://api-v2.nimbuspost.com) ---------- */

type NimbusEnvelope<T> = {
  success?: boolean;
  data?: T;
  error?: { code?: string; detail?: string; status?: number };
};

async function nimbusCall<T>(path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const res = await fetch(`${env.nimbuspostApi}${path}`, {
    method,
    headers: {
      "x-api-key": env.nimbuspostApiKey,
      "x-api-secret": env.nimbuspostApiSecret,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });

  const payload = (await res.json().catch(() => ({}))) as NimbusEnvelope<T>;
  if (!res.ok || payload.success === false) {
    const code = payload.error?.code ? `[${payload.error.code}] ` : "";
    const detail = payload.error?.detail || `HTTP ${res.status}`;
    throw new Error(`NimbusPost ${path} failed: ${code}${detail}`);
  }
  if (payload.data === undefined) {
    throw new Error(`NimbusPost ${path} returned empty data`);
  }
  return payload.data;
}

async function createNimbusShipment(o: OrderRecord): Promise<Shipment> {
  const { parcel } = SHIPPING;
  const weightKg = Math.max(0.1, Math.round(parcel.kgPerPouch * o.pouches * 100) / 100);
  const heightCm = Math.max(5, parcel.cmPerPouch * o.pouches);
  const itemWeightGrams = Math.round(parcel.kgPerPouch * 1000);

  // 1. Create the order in NimbusPost (POST /v2/orders). Does not deduct wallet balance yet.
  const created = await nimbusCall<{ order_id?: string; order_number?: string; order_status?: string }>("/v2/orders", {
    order_number: o.id,
    order_type: "b2c",
    payment_mode: "prepaid",
    warehouse_id: env.nimbuspostWarehouseId,
    order_date: new Date(o.created_at).toISOString(),
    shipping_address: {
      name: o.customer_name,
      ...(o.email ? { email: o.email.slice(0, 100) } : {}),
      address: `${o.address.house}, ${o.address.area}`.slice(0, 200),
      ...(o.address.landmark ? { address_opt: o.address.landmark.slice(0, 200) } : {}),
      pincode: Number(o.address.pincode),
      city: o.address.city,
      state: o.address.state,
      country: "India",
      phone: Number(o.phone),
    },
    items: o.items.map((l) => ({
      name: l.name,
      qty: l.qty,
      price: l.unitPrice,
      sku: l.sku,
      weight: itemWeightGrams,
    })),
    ...(o.delivery_fee > 0 ? { org_charges: { shipping_charges: o.delivery_fee } } : {}),
    package: {
      weight: weightKg,
      length: parcel.lengthCm,
      width: parcel.breadthCm,
      height: heightCm,
    },
  });

  if (!created.order_id) {
    throw new Error("NimbusPost /v2/orders returned no order_id");
  }
  const shipment_id = String(created.order_id);

  // A Razorpay test payment isn't a real sale: keep the order in NimbusPost's New orders list without spending wallet money.
  if (razorpayMode === "test") {
    return { shipment_id, awb: null, courier: null, tracking_url: null };
  }

  // 2. Live sale: auto-book the top-ranked serviceable courier (POST /v2/shipments/book).
  try {
    const booked = await nimbusCall<{
      awb?: string;
      courier_name?: string;
      tracking_url?: string;
      tracking_short_url?: string;
    }>("/v2/shipments/book", { order_id: shipment_id });

    const awb = booked.awb || null;
    const trackingUrl =
      booked.tracking_short_url ||
      booked.tracking_url ||
      (awb ? `https://track.nimbuspost.com/track/${encodeURIComponent(awb)}` : null);

    return {
      shipment_id,
      awb,
      courier: booked.courier_name || null,
      tracking_url: trackingUrl,
    };
  } catch (err) {
    // Booking fails gracefully if wallet balance is ₹0 or no courier is selected — order still stays in NimbusPost.
    console.error(`[delivery] NimbusPost courier booking skipped/failed for ${o.id}:`, (err as Error).message);
    return { shipment_id, awb: null, courier: null, tracking_url: null };
  }
}

/* ---------- Legacy Shiprocket fallback ---------- */

let token: { value: string; expires: number } | null = null;

async function shiprocketLogin(): Promise<string> {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${env.shiprocketApi}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: env.shiprocketEmail, password: env.shiprocketPassword }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Delivery partner login failed with HTTP ${res.status}`);
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("Delivery partner login returned no token");
  token = { value: data.token, expires: Date.now() + 8 * 24 * 60 * 60 * 1000 };
  return token.value;
}

async function shiprocketCall<T>(path: string, body: unknown): Promise<T> {
  const send = async () =>
    fetch(`${env.shiprocketApi}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${await shiprocketLogin()}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  let res = await send();
  if (res.status === 401) {
    token = null;
    res = await send();
  }
  if (!res.ok) throw new Error(`Delivery partner ${path} failed with HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function createShiprocketShipment(o: OrderRecord): Promise<Shipment> {
  const [first, ...rest] = o.customer_name.trim().split(/\s+/);
  const { parcel } = SHIPPING;
  const created = await shiprocketCall<{ shipment_id?: number | string }>("/orders/create/adhoc", {
    order_id: o.id,
    order_date: new Date(o.created_at).toISOString().slice(0, 16).replace("T", " "),
    pickup_location: env.shiprocketPickup,
    billing_customer_name: first,
    billing_last_name: rest.join(" "),
    billing_address: `${o.address.house}, ${o.address.area}`,
    billing_address_2: o.address.landmark,
    billing_city: o.address.city,
    billing_pincode: o.address.pincode,
    billing_state: o.address.state,
    billing_country: "India",
    billing_email: o.email || env.ownerEmail,
    billing_phone: o.phone,
    shipping_is_billing: true,
    order_items: o.items.map((l) => ({ name: l.name, sku: l.sku, units: l.qty, selling_price: l.unitPrice })),
    payment_method: "Prepaid",
    shipping_charges: o.delivery_fee,
    sub_total: o.subtotal,
    length: parcel.lengthCm,
    breadth: parcel.breadthCm,
    height: Math.max(5, parcel.cmPerPouch * o.pouches),
    weight: Math.round(parcel.kgPerPouch * o.pouches * 100) / 100,
  });
  if (!created.shipment_id) throw new Error("Delivery partner returned no shipment ID");
  const shipment_id = String(created.shipment_id);

  if (razorpayMode === "test") return { shipment_id, awb: null, courier: null, tracking_url: null };

  try {
    const assigned = await shiprocketCall<{ response?: { data?: { awb_code?: string; courier_name?: string } } }>("/courier/assign/awb", { shipment_id });
    const awb = assigned.response?.data?.awb_code || null;
    return { shipment_id, awb, courier: assigned.response?.data?.courier_name || null, tracking_url: awb ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}` : null };
  } catch (err) {
    console.error(`[delivery] courier not assigned for ${o.id}:`, (err as Error).message);
    return { shipment_id, awb: null, courier: null, tracking_url: null };
  }
}

/* ---------- Public API used by afterPayment & webhooks ---------- */

/**
 * Books a paid order with the active delivery partner (NimbusPost v2 or Shiprocket).
 */
export async function createShipment(o: OrderRecord): Promise<Shipment | null> {
  if (!features.delivery) return null;
  if (features.nimbuspost) return createNimbusShipment(o);
  return createShiprocketShipment(o);
}

/** Stand-in for local testing. Nothing is sent to the partner and no parcel is booked. */
export function testShipment(o: OrderRecord): Shipment {
  return { shipment_id: `TEST-${o.id}`, awb: `TEST${o.id.slice(3)}`, courier: "Test courier (no parcel booked)", tracking_url: null };
}

/** Translates NimbusPost (v2 status codes & status strings) or Shiprocket status text into our order stages. */
export function mapDeliveryStatus(status: string, statusCode?: string): FulfilmentStatus | null {
  const code = (statusCode ?? "").trim().toUpperCase();
  if (code) {
    if (["DL"].includes(code)) return "delivered";
    if (["CAN", "RT", "RT-IT", "RT-OFD", "RT-UD", "RT-DL", "DG", "LT"].includes(code)) return "cancelled";
    if (["PKD", "IT", "RAD", "OFD", "EX"].includes(code)) return "shipped";
    if (["PP", "PF", "PEX"].includes(code)) return "packed";
  }

  const s = status.toUpperCase();
  if (!s) return null;
  if (s.includes("CANCEL") || s.includes("RTO") || s === "LOST" || s === "DAMAGED") return "cancelled";
  if (s === "DELIVERED") return "delivered";
  if (s.includes("UNDELIVERED") || s === "EXCEPTION" || s === "FAILED") return "shipped";
  if (s.includes("PICKED") || s === "PICKUP COMPLETED" || s.includes("SHIPPED") || s.includes("TRANSIT") || s === "RAD" || s.includes("OUT FOR")) return "shipped";
  if (s === "BOOKED" || s.includes("PICKUP") || s.includes("MANIFEST") || s.includes("AWB")) return "packed";
  return null;
}

function safeEqualString(expected: string, received: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Verifies NimbusPost v2 webhook signature (`x-nimbus-signature: sha256=<hex>` or legacy `X-Hmac-SHA256` base64). */
export function verifyNimbuspostWebhook(rawBody: string, headers: Headers): boolean {
  const secret = env.nimbuspostWebhookSecret;
  if (!secret) return false;

  const v2Sig = headers.get("x-nimbus-signature");
  if (v2Sig) {
    const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
    return safeEqualString(expected, v2Sig.trim().toLowerCase());
  }

  const v1Sig = headers.get("x-hmac-sha256");
  if (v1Sig) {
    const expected = createHmac("sha256", secret).update(rawBody).digest("base64");
    return safeEqualString(expected, v1Sig.trim());
  }

  return false;
}

/** Legacy Shiprocket token verifier. */
export function verifyDeliveryWebhook(received: string | null): boolean {
  if (!env.shiprocketWebhookToken || !received) return false;
  return safeEqualString(env.shiprocketWebhookToken, received);
}
