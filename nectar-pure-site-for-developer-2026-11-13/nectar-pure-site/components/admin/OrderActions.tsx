"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { FulfilmentStatus, PaymentStatus } from "@/lib/orders";
import { FULFILMENT_LABEL } from "@/lib/admin/format";

const field = "mt-1 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";
const primary = "rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
const secondary = "rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30 disabled:opacity-60";

type Props = {
  id: string;
  payment: PaymentStatus;
  fulfilment: FulfilmentStatus;
  trackingUrl: string;
  courier: string;
  awb: string;
  note: string;
  viaRazorpay: boolean;
};

export function OrderActions(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async (key: string, body: Record<string, unknown>, done: string) => {
    setBusy(key);
    setMsg(null);
    const res = await fetch(`/api/admin/orders/${p.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
    setBusy(null);
    if (res?.status === 401) {
      window.location.href = "/admin/login";
      return;
    }
    setMsg(res?.ok ? { ok: true, text: done } : { ok: false, text: data?.error || "Couldn't save. Please try again." });
    if (res?.ok) router.refresh();
  };

  const saveDelivery = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void send("delivery", { action: "fulfilment", status: f.get("status"), trackingUrl: f.get("trackingUrl"), courier: f.get("courier"), awb: f.get("awb") }, "Delivery details saved.");
  };
  const saveNote = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void send("note", { action: "note", note: new FormData(e.currentTarget).get("note") }, "Note saved.");
  };
  const markPaid = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!window.confirm("Mark this order as paid? Only do this once the money is in your account.")) return;
    void send("paid", { action: "paid", method: f.get("method"), runAfterPayment: f.get("runAfterPayment") === "on" }, "Marked as paid.");
  };
  const markRefunded = () => {
    if (!window.confirm("Have you already refunded this order in the Razorpay dashboard? This only records it here; it does not send money.")) return;
    void send("refund", { action: "refunded" }, "Marked as refunded.");
  };

  const canShip = p.payment === "paid";

  return (
    <div className="space-y-4">
      {msg && (
        <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${msg.ok ? "bg-leaf text-forest-deep" : "bg-purity-red/10 text-purity-red"}`}>
          {msg.text}
        </p>
      )}

      <form onSubmit={saveDelivery} className="space-y-3">
        <label className="block text-sm font-semibold">
          Delivery status
          <select name="status" defaultValue={p.fulfilment} className={field}>
            {(Object.keys(FULFILMENT_LABEL) as FulfilmentStatus[]).map((k) => (
              <option key={k} value={k} disabled={!canShip && k !== "new" && k !== "cancelled"}>
                {FULFILMENT_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        {!canShip && <p className="text-xs text-ink/65">Unpaid orders can only be cancelled, not packed or shipped.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Courier
            <input name="courier" defaultValue={p.courier} maxLength={60} placeholder="e.g. Delhivery" className={field} />
          </label>
          <label className="block text-sm font-semibold">
            AWB / tracking number
            <input name="awb" defaultValue={p.awb} maxLength={40} pattern="[A-Za-z0-9-]*" className={field} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Tracking link (customers see it on Track order)
          <input name="trackingUrl" type="url" defaultValue={p.trackingUrl} maxLength={500} placeholder="https://…" className={field} />
        </label>
        <button type="submit" disabled={busy !== null} className={primary}>{busy === "delivery" ? "Saving…" : "Save delivery details"}</button>
      </form>

      <form onSubmit={saveNote} className="space-y-2 border-t border-ink/10 pt-4">
        <label className="block text-sm font-semibold">
          Private note (only admins see this)
          <textarea name="note" defaultValue={p.note} maxLength={2000} rows={3} className={field} />
        </label>
        <button type="submit" disabled={busy !== null} className={secondary}>{busy === "note" ? "Saving…" : "Save note"}</button>
      </form>

      {!p.viaRazorpay && (p.payment === "pending" || p.payment === "failed") && (
        <form onSubmit={markPaid} className="space-y-2 border-t border-ink/10 pt-4">
          <p className="text-sm font-semibold">Payment received outside the website?</p>
          <label className="block text-sm">
            How did they pay?
            <select name="method" defaultValue="upi" className={field}>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank transfer</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="runAfterPayment" className="mt-1" />
            <span>Also book the courier and send the order emails (same as a website order)</span>
          </label>
          <button type="submit" disabled={busy !== null} className={primary}>{busy === "paid" ? "Saving…" : "Mark as paid"}</button>
        </form>
      )}

      {p.payment === "paid" && (
        <div className="space-y-2 border-t border-ink/10 pt-4">
          <p className="text-sm text-ink/70">
            Refunds are made in the Razorpay dashboard (or by UPI for WhatsApp orders). After refunding, record it here so sales figures stay right.
          </p>
          <button type="button" onClick={markRefunded} disabled={busy !== null} className={secondary}>{busy === "refund" ? "Saving…" : "Mark as refunded"}</button>
        </div>
      )}
    </div>
  );
}
