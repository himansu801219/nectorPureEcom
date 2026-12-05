import type { Metadata } from "next";
import { ORDER_ID_RE } from "@/lib/validation";
import { orderPages } from "@/content/site-copy";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Payment failed", robots: { index: false, follow: false } };

export default async function FailedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = typeof sp.order === "string" ? sp.order.toUpperCase() : "";
  const orderId = ORDER_ID_RE.test(raw) ? raw : null;

  return (
    <section className="grid min-h-[80vh] place-items-center bg-cream pb-20 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-2xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-white text-purity-red shadow-soft ring-1 ring-purity-red/20">
          <Icon name="alert" size={30} />
        </span>
        <h1 className="mt-6 text-display">{orderPages.failedTitle}</h1>
        <p className="mx-auto mt-4 max-w-lg text-lead text-ink/75">{orderPages.failedBody}</p>
        {orderId && (
          <p className="mt-4 text-ink/70">
            {orderPages.orderIdLabel}: <span className="font-display font-bold text-ink">{orderId}</span>
          </p>
        )}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {/* Cart is kept on failure, so retry goes straight back to checkout. */}
          <ButtonLink href="/checkout" variant="primary" size="lg" full>{orderPages.retry}</ButtonLink>
          <ButtonLink
            href={whatsappLink(`Hi Nectar Pure! My online payment didn't go through${orderId ? ` (order ${orderId})` : ""}. Can you help me order?`)}
            external
            variant="outline"
            size="lg"
            full
          >
            <Icon name="whatsapp" /> {orderPages.orWhatsapp}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
