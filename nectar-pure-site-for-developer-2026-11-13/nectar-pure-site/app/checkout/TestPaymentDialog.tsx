"use client";
import { useEffect, useRef } from "react";
import { formatINR } from "@/lib/products";
import { Icon } from "@/components/ui/Icon";

/**
 * Stands in for the Razorpay window on your own computer until its keys are added.
 * Left out of production builds altogether (see CheckoutClient).
 */
export default function TestPaymentDialog({
  orderId,
  total,
  busy,
  onResult,
  onCancel,
}: {
  orderId: string;
  total: number;
  busy: boolean;
  onResult: (paid: boolean) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="test-pay-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      // A dialog sits above the site's custom cursor, so it needs the normal pointer back.
      className="m-auto w-[min(92vw,26rem)] cursor-auto rounded-[var(--radius-card)] bg-white p-6 text-ink shadow-lift backdrop:bg-ink/60 [&_button]:cursor-pointer!"
    >
      <p className="inline-block rounded-lg bg-leaf px-3 py-1 text-sm font-bold text-forest-deep">Test mode · no real money</p>
      <h2 id="test-pay-title" className="mt-4 text-2xl">Test payment</h2>
      <p className="mt-1 text-ink/70">Order {orderId}</p>
      <p className="mt-3 font-display text-4xl font-extrabold text-forest tabular-nums">{formatINR(total)}</p>
      <p className="mt-3 text-sm text-ink/75">
        The real Razorpay window opens here once you add your keys. This screen appears only on your own computer, never on the live website.
      </p>
      <div className="mt-5 grid gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => onResult(true)}
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-pure-green px-6 font-display text-lg font-bold text-white transition hover:bg-forest disabled:opacity-70"
        >
          <Icon name="check" size={20} /> Payment succeeds
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onResult(false)}
          className="min-h-12 rounded-full px-6 font-display font-bold text-ink ring-1 ring-ink/20 transition hover:bg-cream disabled:opacity-70"
        >
          Payment fails
        </button>
        <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 text-sm font-semibold text-ink/65 underline underline-offset-4 hover:text-ink disabled:opacity-70">
          Close without paying
        </button>
      </div>
    </dialog>
  );
}
