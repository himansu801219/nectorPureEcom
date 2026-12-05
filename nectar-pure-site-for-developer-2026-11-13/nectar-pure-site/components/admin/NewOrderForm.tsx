"use client";
import { useState, type FormEvent } from "react";
import { computeTotals, formatINR, LIMITS } from "@/lib/products";
import { INDIAN_STATES } from "@/lib/validation";

const field = "mt-1 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";

export function NewOrderForm() {
  const [pouches, setPouches] = useState(1);
  const [paid, setPaid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const totals = computeTotals(pouches);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    setBusy(true);
    setErrors([]);
    const res = await fetch("/api/admin/orders/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: { name: s("name"), phone: s("phone"), email: s("email"), house: s("house"), area: s("area"), landmark: s("landmark"), city: s("city"), state: s("state"), pincode: s("pincode") },
        pouches,
        paid,
        method: s("method") || "upi",
        runAfterPayment: f.get("runAfterPayment") === "on",
        note: s("note"),
      }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { orderId?: string; error?: string; fields?: { path: string; message: string }[] } | undefined;
    if (res?.ok && data?.orderId) {
      window.location.href = `/admin/orders/${data.orderId}`;
      return;
    }
    if (res?.status === 401) {
      window.location.href = "/admin/login";
      return;
    }
    setBusy(false);
    setErrors(data?.fields?.length ? data.fields.map((x) => `${x.path.replace("customer.", "")}: ${x.message}`) : [data?.error || "Couldn't save. Please try again."]);
  };

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
      <section className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10 lg:col-span-2">
        <h2 className="font-display font-bold">Customer and address</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Full name<input name="name" required maxLength={80} className={field} /></label>
          <label className="text-sm font-semibold">Mobile (10 digits)<input name="phone" required inputMode="numeric" maxLength={14} className={field} /></label>
          <label className="text-sm font-semibold sm:col-span-2">Email (optional)<input name="email" type="email" maxLength={120} className={field} /></label>
          <label className="text-sm font-semibold">House / flat / building<input name="house" required maxLength={120} className={field} /></label>
          <label className="text-sm font-semibold">Area / street<input name="area" required maxLength={160} className={field} /></label>
          <label className="text-sm font-semibold">Landmark (optional)<input name="landmark" maxLength={120} className={field} /></label>
          <label className="text-sm font-semibold">Pincode<input name="pincode" required inputMode="numeric" maxLength={6} className={field} /></label>
          <label className="text-sm font-semibold">City<input name="city" required maxLength={60} className={field} /></label>
          <label className="text-sm font-semibold">
            State
            <select name="state" required defaultValue="Bihar" className={field}>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-semibold">Private note (optional)<textarea name="note" rows={2} maxLength={2000} className={field} placeholder="e.g. Ordered on WhatsApp, wants evening delivery" /></label>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10">
        <h2 className="font-display font-bold">Order</h2>
        <label className="block text-sm font-semibold">
          Number of 250 g pouches
          <input type="number" min={1} max={LIMITS.maxPouches} value={pouches} onChange={(e) => setPouches(Math.max(1, Math.min(LIMITS.maxPouches, Number(e.target.value) || 1)))} className={field} />
        </label>
        <ul className="space-y-1 text-sm">
          {totals.lines.map((l) => (
            <li key={l.packId} className="flex justify-between"><span>{l.qty} × {l.netWeight}</span><span className="tabular-nums">{formatINR(l.lineTotal)}</span></li>
          ))}
          <li className="flex justify-between text-ink/70"><span>Delivery</span><span>{totals.deliveryFee ? formatINR(totals.deliveryFee) : "Free"}</span></li>
          <li className="flex justify-between border-t border-ink/10 pt-1 font-bold"><span>Total</span><span className="tabular-nums">{formatINR(totals.total)}</span></li>
        </ul>
        <p className="text-xs text-ink/60">Same prices as the website (from lib/products.ts).</p>

        <fieldset className="space-y-2 border-t border-ink/10 pt-3">
          <legend className="text-sm font-semibold">Payment</legend>
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="paidChoice" checked={paid} onChange={() => setPaid(true)} /> Already paid</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="paidChoice" checked={!paid} onChange={() => setPaid(false)} /> Not paid yet (mark it paid later)</label>
          {paid && (
            <>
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
                <span>Book the courier and send order emails now (same as a website order)</span>
              </label>
            </>
          )}
        </fieldset>

        {errors.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-xl bg-purity-red/10 p-3 text-sm text-purity-red">
            {errors.map((x) => <li key={x}>{x}</li>)}
          </ul>
        )}
        <button type="submit" disabled={busy} className="w-full rounded-full bg-forest px-5 py-3 font-display font-bold text-white disabled:opacity-60">
          {busy ? "Saving…" : `Save order · ${formatINR(totals.total)}`}
        </button>
      </section>
    </form>
  );
}
