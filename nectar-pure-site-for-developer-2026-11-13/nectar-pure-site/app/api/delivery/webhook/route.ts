import type { NextRequest } from "next/server";
import { json, fail } from "@/lib/http";
import { mapDeliveryStatus, verifyDeliveryWebhook, verifyNimbuspostWebhook } from "@/lib/shipping";
import { updateDeliveryStatus } from "@/lib/orders";
import { features } from "@/lib/env";

export const runtime = "nodejs";

type DeliveryEvent = {
  // NimbusPost v2 webhook fields
  order_number?: string;
  awb_number?: string;
  status?: string;
  status_code?: string;
  courier_name?: string;
  // Legacy / Shiprocket fields
  awb?: string | number;
  order_id?: string;
  current_status?: string;
  shipment_status?: string;
};

// Delivery partner → server: keeps /track up to date as the parcel moves.
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 200_000) return fail("Payload too large", 413);

  const validNimbus = verifyNimbuspostWebhook(raw, req.headers);
  const validShiprocket = verifyDeliveryWebhook(req.headers.get("x-api-key"));
  if (!validNimbus && !validShiprocket) {
    return fail("Invalid signature or token", 401);
  }

  let evt: DeliveryEvent;
  try {
    evt = JSON.parse(raw) as DeliveryEvent;
  } catch {
    return fail("Invalid JSON", 400);
  }

  const rawStatus = String(evt.status ?? evt.current_status ?? evt.shipment_status ?? "");
  const status = mapDeliveryStatus(rawStatus, evt.status_code);
  if (!status) return json({ ok: true, ignored: true });

  const awbRaw = evt.awb_number || evt.awb;
  const awb = awbRaw ? String(awbRaw).trim() : undefined;
  const refCandidate = String(evt.order_number || evt.order_id || "").trim();
  const orderId = /^NP-[2-9A-HJ-NP-Z]{6}/.test(refCandidate) ? refCandidate.slice(0, 9) : undefined;
  if (!awb && !orderId) return json({ ok: true, ignored: true });

  const trackingUrl = awb
    ? features.nimbuspost
      ? `https://track.nimbuspost.com/track/${encodeURIComponent(awb)}`
      : `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`
    : undefined;

  try {
    const found = await updateDeliveryStatus({ orderId, awb }, status, trackingUrl, {
      ...(awb ? { awb } : {}),
      ...(evt.courier_name ? { courier: String(evt.courier_name).slice(0, 60) } : {}),
    });
    return json({ ok: true, updated: found });
  } catch (err) {
    console.error("[delivery/webhook]", (err as Error).message);
    return fail("Temporary error", 500);
  }
}
