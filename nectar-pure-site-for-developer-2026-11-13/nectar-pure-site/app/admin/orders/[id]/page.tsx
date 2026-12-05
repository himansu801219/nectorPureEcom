import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/OrderActions";
import { Card, PageTitle, PayBadge, ShipBadge, Tag } from "@/components/admin/ui";
import { listAudit } from "@/lib/admin/audit";
import { requireAdmin } from "@/lib/admin/auth";
import { isManualOrder, ordersForPhone } from "@/lib/admin/data";
import { fmtDateTime, rupees, waLink } from "@/lib/admin/format";
import { getOrder, isTestOrder } from "@/lib/orders";
import { orderIdSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Order" };

const ACTION_LABEL: Record<string, string> = {
  order_status: "Delivery details changed",
  order_note: "Note changed",
  order_refunded: "Marked refunded",
  order_paid_manual: "Marked paid (outside the website)",
  order_created_manual: "Order added by hand",
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = orderIdSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const o = await getOrder(id.data);
  if (!o) notFound();
  const [others, history] = await Promise.all([ordersForPhone(o.phone, o.id), listAudit(500).then((a) => a.filter((e) => e.target === o.id))]);
  const first = o.customer_name.split(" ")[0];
  const a = o.address;

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/orders" className="font-semibold text-forest underline">← All orders</Link></p>
      <PageTitle
        title={`Order ${o.id}`}
        sub={`Placed ${fmtDateTime(o.created_at)} (IST)${o.updated_at ? ` · last changed ${fmtDateTime(o.updated_at)}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PayBadge s={o.payment_status} />
            <ShipBadge s={o.fulfilment_status} />
            {isManualOrder(o) && <Tag>WhatsApp / manual</Tag>}
            {isTestOrder(o) && <Tag>Test order</Tag>}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Items">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-ink/10">
                {(o.items ?? []).map((l) => (
                  <tr key={l.packId}>
                    <td className="py-2">{l.name}</td>
                    <td className="py-2 text-right tabular-nums">{l.qty} × {rupees(l.unitPrice)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{rupees(l.lineTotal)}</td>
                  </tr>
                ))}
                <tr><td className="py-2 text-ink/70" colSpan={2}>Subtotal ({o.pouches} {o.pouches === 1 ? "pouch" : "pouches"} of 250 g)</td><td className="py-2 text-right tabular-nums">{rupees(o.subtotal)}</td></tr>
                <tr><td className="py-2 text-ink/70" colSpan={2}>Delivery</td><td className="py-2 text-right tabular-nums">{o.delivery_fee ? rupees(o.delivery_fee) : "Free"}</td></tr>
                <tr><td className="py-2 font-bold" colSpan={2}>Total</td><td className="py-2 text-right font-display text-lg font-bold tabular-nums">{rupees(o.total)}</td></tr>
              </tbody>
            </table>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Customer">
              <p className="font-semibold">{o.customer_name}</p>
              <p className="mt-1"><a href={`tel:+91${o.phone}`} className="text-forest underline">+91 {o.phone}</a></p>
              {o.email && <p className="mt-1 break-all"><a href={`mailto:${o.email}`} className="text-forest underline">{o.email}</a></p>}
              <p className="mt-1 text-sm text-ink/65">{o.customer_id ? "Has an account" : "Guest checkout"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={waLink(o.phone, `Hi ${first}, this is Nectar Pure about your order ${o.id}.`)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-forest px-3 py-1.5 text-sm font-semibold text-white">WhatsApp</a>
                {o.tracking_url && (
                  <a href={waLink(o.phone, `Hi ${first}, your Nectar Pure order ${o.id} is on its way! Track it here: ${o.tracking_url}`)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-forest ring-1 ring-forest/30">Send tracking link</a>
                )}
              </div>
            </Card>
            <Card title="Delivery address">
              <address className="not-italic leading-relaxed">
                {o.customer_name}<br />
                {a.house}<br />
                {a.area}<br />
                {a.landmark && <>Near {a.landmark}<br /></>}
                {a.city}, {a.state} – {a.pincode}<br />
                Mobile: {o.phone}
              </address>
            </Card>
          </div>

          <Card title="Payment and delivery details">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div><dt className="text-ink/60">Razorpay order</dt><dd className="font-mono break-all">{o.razorpay_order_id ?? "—"}</dd></div>
              <div><dt className="text-ink/60">Payment ID</dt><dd className="font-mono break-all">{o.razorpay_payment_id ?? "—"}</dd></div>
              <div><dt className="text-ink/60">Courier</dt><dd>{o.courier ?? "—"}</dd></div>
              <div><dt className="text-ink/60">AWB</dt><dd className="font-mono">{o.awb ?? "—"}</dd></div>
              <div><dt className="text-ink/60">Shipment ID</dt><dd className="font-mono">{o.shipment_id ?? "—"}</dd></div>
              <div><dt className="text-ink/60">Tracking link</dt><dd className="break-all">{o.tracking_url ? <a href={o.tracking_url} target="_blank" rel="noopener noreferrer nofollow" className="text-forest underline">{o.tracking_url}</a> : "—"}</dd></div>
            </dl>
            {o.razorpay_payment_id?.startsWith("pay_") && (
              <p className="mt-3 text-sm">
                <a href={`https://dashboard.razorpay.com/app/payments/${encodeURIComponent(o.razorpay_payment_id)}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline">Open this payment in Razorpay ↗</a>
              </p>
            )}
          </Card>

          {others.length > 0 && (
            <Card title={`Other orders from this mobile number (${others.length})`}>
              <ul className="divide-y divide-ink/10 text-sm">
                {others.map((x) => (
                  <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <Link href={`/admin/orders/${x.id}`} className="font-mono font-semibold text-forest underline">{x.id}</Link>
                    <span className="text-ink/65">{fmtDateTime(x.created_at)}</span>
                    <span className="tabular-nums">{rupees(x.total)}</span>
                    <PayBadge s={x.payment_status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title="Update this order">
            <OrderActions
              id={o.id}
              payment={o.payment_status}
              fulfilment={o.fulfilment_status}
              trackingUrl={o.tracking_url ?? ""}
              courier={o.courier ?? ""}
              awb={o.awb ?? ""}
              note={o.admin_note ?? ""}
              viaRazorpay={Boolean(o.razorpay_order_id)}
            />
          </Card>
          <Card title="History">
            {history.length ? (
              <ol className="space-y-2 text-sm">
                {history.map((h) => (
                  <li key={h.id}>
                    <span className="font-semibold">{ACTION_LABEL[h.action] ?? h.action}</span>
                    {h.action === "order_status" && h.details?.to ? <> → {String(h.details.to)}</> : null}
                    <span className="block text-xs text-ink/55">{fmtDateTime(h.at)} · {h.admin_email}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-ink/60">No changes made in the admin panel yet.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
