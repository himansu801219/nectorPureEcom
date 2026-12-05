"use client";
// Thin wrapper over GA4 (gtag) and the Meta Pixel (fbq). Both are no-ops unless
// their IDs are set and the scripts have loaded (see components/Analytics.tsx).

export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID || "";
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

type Item = { item_id: string; item_name: string; price: number; quantity: number; item_variant?: string };

type Win = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

const META_EVENT: Record<string, string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  add_payment_info: "AddPaymentInfo",
  purchase: "Purchase",
};

export type AnalyticsEvent =
  | "view_item"
  | "select_pack_size"
  | "add_to_cart"
  | "begin_checkout"
  | "add_payment_info"
  | "purchase"
  | "whatsapp_click";

export function track(event: AnalyticsEvent, params: { value?: number; items?: Item[]; [k: string]: unknown } = {}) {
  if (typeof window === "undefined") return;
  const w = window as Win;
  const payload = { currency: "INR", ...params };
  try {
    w.gtag?.("event", event, payload);
    const metaName = META_EVENT[event];
    if (metaName) {
      w.fbq?.("track", metaName, {
        currency: "INR",
        value: params.value,
        content_type: "product",
        content_ids: params.items?.map((i) => i.item_id),
      });
    } else {
      w.fbq?.("trackCustom", event, params);
    }
  } catch {
    /* analytics must never break the shop */
  }
}
