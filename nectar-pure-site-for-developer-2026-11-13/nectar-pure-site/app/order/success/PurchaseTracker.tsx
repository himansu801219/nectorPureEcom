"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

/** Fires the analytics "purchase" event once, using the order saved at checkout. */
export function PurchaseTracker({ orderId }: { orderId: string }) {
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("np-last-order");
      if (!raw) return;
      const o = JSON.parse(raw) as { id?: string; total?: number; method?: string; items?: unknown[] };
      if (o.id !== orderId || typeof o.total !== "number") return;
      track("purchase", { transaction_id: o.id, value: o.total, payment_type: o.method, items: Array.isArray(o.items) ? (o.items as never[]) : [] });
      sessionStorage.removeItem("np-last-order");
    } catch {}
  }, [orderId]);
  return null;
}
