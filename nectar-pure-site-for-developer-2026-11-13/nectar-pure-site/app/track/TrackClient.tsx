"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { m } from "framer-motion";
import { z } from "zod";
import { trackSchema } from "@/lib/validation";
import { formatINR } from "@/lib/products";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { track as copy } from "@/content/site-copy";

type TrackInput = z.input<typeof trackSchema>;
type Order = {
  id: string;
  createdAt: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  trackingUrl: string | null;
  courier: string | null;
  total: number;
  items: { name: string; qty: number }[];
};

const STEPS = ["new", "packed", "shipped", "delivered"] as const;

export function TrackClient() {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<TrackInput>({ resolver: zodResolver(trackSchema), mode: "onTouched" });

  const onSubmit = handleSubmit(async (values) => {
    setBusy(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch("/api/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.order) setOrder(data.order as Order);
      else setError(res.status === 404 ? copy.notFound : data.error || copy.notFound);
    } catch {
      setError(copy.notFound);
    } finally {
      setBusy(false);
    }
  });

  const stepIndex = order ? STEPS.indexOf(order.fulfilmentStatus as (typeof STEPS)[number]) : -1;

  return (
    <div className="mt-8 space-y-6">
      <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-4 rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:grid-cols-2 md:p-7">
        <Field id="orderId" label={copy.orderId} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={9} error={errors.orderId?.message} {...register("orderId")} />
        <Field id="trackPhone" label={copy.phone} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={16} error={errors.phone?.message} {...register("phone")} />
        <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-forest px-6 font-display text-lg font-bold text-white transition hover:bg-forest-deep disabled:opacity-60 sm:col-span-2">
          {busy ? "Checking…" : copy.submit}
        </button>
      </form>

      <div aria-live="polite">
        {busy && (
          <div className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7 space-y-4">
            <div className="flex justify-between">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-4 w-48" />
            <div className="grid grid-cols-4 gap-2 pt-4">
              <Skeleton className="h-2 rounded-full" />
              <Skeleton className="h-2 rounded-full" />
              <Skeleton className="h-2 rounded-full" />
              <Skeleton className="h-2 rounded-full" />
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-white p-4 font-medium text-purity-red ring-1 ring-purity-red/30">
            <Icon name="alert" className="mt-0.5 shrink-0" /> {error}
          </p>
        )}
        {order && (
          <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">Order {order.id}</h2>
              <p className="text-sm text-ink/70">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
            </div>
            <p className="mt-1 text-ink/75">
              {copy.payment[order.paymentStatus] ?? order.paymentStatus} · {formatINR(order.total)}
            </p>

            {order.fulfilmentStatus === "cancelled" ? (
              <p className="mt-6 rounded-xl bg-cream p-4 font-semibold text-purity-red">{copy.statuses.cancelled}</p>
            ) : (
              <ol className="mt-6 grid grid-cols-4 gap-2">
                {STEPS.map((s, i) => (
                  <li key={s} className="text-center">
                    <span className={`block h-2 rounded-full ${i <= stepIndex ? "bg-pure-green" : "bg-leaf"}`} />
                    <span className={`mt-2 block text-xs font-semibold sm:text-sm ${i <= stepIndex ? "text-forest" : "text-ink/70"}`}>{copy.statuses[s]}</span>
                  </li>
                ))}
              </ol>
            )}

            <ul className="mt-6 space-y-1 text-ink/80">
              {order.items.map((it) => (
                <li key={it.name}>{it.qty > 1 ? `${it.name} × ${it.qty}` : it.name}</li>
              ))}
            </ul>
            {order.courier && <p className="mt-4 text-ink/80">{copy.courier}: {order.courier}</p>}
            {order.trackingUrl && (
              <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-pure-green px-6 font-display text-[1.1875rem] font-bold text-white">
                <Icon name="truck" /> {copy.trackingLink}
              </a>
            )}
          </m.div>
        )}
      </div>
    </div>
  );
}
