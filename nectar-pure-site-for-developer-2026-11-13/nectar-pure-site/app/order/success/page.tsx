import type { Metadata } from "next";
import Image from "next/image";
import pack from "@/public/product/pack-front.png";
import { features } from "@/lib/env";
import { getOrder, isTestOrder } from "@/lib/orders";
import { ORDER_ID_RE } from "@/lib/validation";
import { orderPages } from "@/content/site-copy";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PurchaseTracker } from "./PurchaseTracker";

export const metadata: Metadata = { title: "Order placed", robots: { index: false, follow: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = typeof sp.order === "string" ? sp.order.toUpperCase() : "";
  // Only a well-formed order ID is ever echoed back to the page.
  const orderId = ORDER_ID_RE.test(raw) ? raw : null;
  const testOrder = features.testPayments && orderId ? await getOrder(orderId) : null;

  return (
    <section className="surface-forest grain relative overflow-hidden pb-20 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x grid items-center gap-10 md:grid-cols-2">
        <div>
          <span className="grid size-14 place-items-center rounded-full bg-pure-green text-white shadow-glow">
            <Icon name="check" size={30} />
          </span>
          {testOrder && isTestOrder(testOrder) && (
            <p className="mt-6 max-w-lg rounded-2xl bg-white p-4 font-semibold text-forest-deep">
              This was a test order. No money was taken and no parcel was booked. Customers will see this same page after a real payment.
            </p>
          )}
          <h1 className="mt-6 text-display text-white">{orderPages.successTitle}</h1>
          <p className="mt-4 max-w-lg text-lead text-white/85">{orderPages.successBodyOnline}</p>
          {orderId && (
            <p className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-3 ring-1 ring-white/15">
              <span className="text-white/80">{orderPages.orderIdLabel}</span>
              <span className="font-display text-2xl font-extrabold tracking-wider text-white">{orderId}</span>
            </p>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/track" variant="primary" size="lg" full>{orderPages.track}</ButtonLink>
            <ButtonLink href="/" variant="ghost" size="lg" full>{orderPages.continue}</ButtonLink>
          </div>
        </div>
        <div className="relative mx-auto w-[min(60vw,320px)]">
          <div aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-pure-green/30 blur-3xl" />
          <Image src={pack} alt="Nectar Pure All-in-1 Masala pouch" sizes="320px" className="h-auto w-full drop-shadow-[0_40px_40px_rgb(0_0_0/0.35)] motion-safe:animate-[pouch-float_6s_ease-in-out_infinite]" priority />
        </div>
      </div>
      {orderId && <PurchaseTracker orderId={orderId} />}
    </section>
  );
}
