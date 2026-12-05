// Display helpers for the admin panel (safe in server and browser code).
import type { FulfilmentStatus, PaymentStatus } from "../orders";

const TZ = "Asia/Kolkata";
const dateTime = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const dateOnly = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-IN");

export const fmtDateTime = (iso: string) => dateTime.format(new Date(iso));
export const fmtDate = (iso: string) => dateOnly.format(new Date(iso));
export const rupees = (n: number) => inr.format(n);
export const count = (n: number) => num.format(n);

/** "3 min ago", "5 h ago", "2 days ago". */
export function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86_400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export const PAYMENT_LABEL: Record<PaymentStatus, string> = { pending: "Awaiting payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded" };
export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = { new: "To pack", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

export const PAYMENT_TONE: Record<PaymentStatus, string> = {
  pending: "bg-cream text-ink ring-ink/20",
  paid: "bg-leaf text-forest-deep ring-forest/25",
  failed: "bg-purity-red/10 text-purity-red ring-purity-red/30",
  refunded: "bg-ink/5 text-ink/70 ring-ink/15",
};
export const FULFILMENT_TONE: Record<FulfilmentStatus, string> = {
  new: "bg-purity-red/10 text-purity-red ring-purity-red/30",
  packed: "bg-cream text-ink ring-ink/20",
  shipped: "bg-leaf text-forest ring-forest/25",
  delivered: "bg-forest text-white ring-forest",
  cancelled: "bg-ink/5 text-ink/60 ring-ink/15",
};

/** WhatsApp chat with a customer (10-digit Indian mobile), with an optional first message. */
export const waLink = (phone: string, text = "") => `https://wa.me/91${phone.replace(/\D/g, "").slice(-10)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Percentage change, or null when there's nothing to compare with. */
export const change = (now: number, before: number | undefined | null) => (before ? Math.round(((now - before) / before) * 100) : null);
