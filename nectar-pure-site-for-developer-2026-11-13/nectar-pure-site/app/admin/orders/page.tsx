import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageTitle, PayBadge, ShipBadge, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { filtersFrom, isManualOrder, listOrders, PAGE_SIZE } from "@/lib/admin/data";
import { count, fmtDateTime, FULFILMENT_LABEL, PAYMENT_LABEL, rupees } from "@/lib/admin/format";
import { isTestOrder, type FulfilmentStatus, type PaymentStatus } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

const field = "mt-1 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const f = filtersFrom(await searchParams);
  const { rows, total } = await listOrders(f);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Keeps the current filters when moving between pages or downloading.
  const qs = (extra: Record<string, string | number>) => {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.pay && f.pay !== "all") p.set("pay", f.pay);
    if (f.ship && f.ship !== "all") p.set("ship", f.ship);
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
    for (const [k, v] of Object.entries(extra)) p.set(k, String(v));
    return p.toString();
  };

  return (
    <>
      <PageTitle
        title="Orders"
        sub={`${count(total)} order${total === 1 ? "" : "s"} match. Newest first.`}
        actions={
          <>
            <Link href="/admin/orders/new" className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white">+ Add WhatsApp order</Link>
            <a href={`/api/admin/orders/export?${qs({})}`} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30">Download Excel (CSV)</a>
          </>
        }
      />

      {/* A plain form: filters work even before any JavaScript loads. */}
      <form method="get" className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10 md:grid-cols-6">
        <label className="col-span-2 text-sm font-semibold">
          Search
          <input name="q" defaultValue={f.q} maxLength={80} placeholder="Order ID, mobile, name, email or city" className={field} />
        </label>
        <label className="text-sm font-semibold">
          Payment
          <select name="pay" defaultValue={f.pay} className={field}>
            <option value="all">All</option>
            {(Object.keys(PAYMENT_LABEL) as PaymentStatus[]).map((k) => (
              <option key={k} value={k}>{PAYMENT_LABEL[k]}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Delivery
          <select name="ship" defaultValue={f.ship} className={field}>
            <option value="all">All</option>
            <option value="toship">Waiting to ship (paid)</option>
            {(Object.keys(FULFILMENT_LABEL) as FulfilmentStatus[]).map((k) => (
              <option key={k} value={k}>{FULFILMENT_LABEL[k]}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          From
          <input type="date" name="from" defaultValue={f.from} className={field} />
        </label>
        <label className="text-sm font-semibold">
          To
          <input type="date" name="to" defaultValue={f.to} className={field} />
        </label>
        <div className="col-span-2 flex gap-2 md:col-span-6">
          <button type="submit" className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-white">Show orders</button>
          <Link href="/admin/orders" className="rounded-full px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30">Clear</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <Empty>No orders match these filters.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-ink/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-leaf text-xs uppercase tracking-wide text-forest-deep">
              <tr>
                <th className="px-3 py-2.5">Order</th>
                <th className="px-3 py-2.5">Date (IST)</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Place</th>
                <th className="px-3 py-2.5 text-right">Packs</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5">Payment</th>
                <th className="px-3 py-2.5">Delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-cream">
                  <td className="px-3 py-2.5">
                    <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-forest underline-offset-2 hover:underline">{o.id}</Link>
                    {isManualOrder(o) && <span className="ml-1"><Tag>WhatsApp</Tag></span>}
                    {isTestOrder(o) && <span className="ml-1"><Tag>Test</Tag></span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink/75">{fmtDateTime(o.created_at)}</td>
                  <td className="px-3 py-2.5">
                    {o.customer_name}
                    <span className="block text-xs text-ink/55">{o.phone}</span>
                  </td>
                  <td className="px-3 py-2.5 text-ink/75">{o.address?.city}, {o.address?.state}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{o.pouches}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{rupees(o.total)}</td>
                  <td className="px-3 py-2.5"><PayBadge s={o.payment_status} /></td>
                  <td className="px-3 py-2.5"><ShipBadge s={o.fulfilment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-2 text-sm">
          {f.page! > 1 ? <Link href={`/admin/orders?${qs({ page: f.page! - 1 })}`} className="rounded-full bg-white px-4 py-2 font-semibold ring-1 ring-ink/15">← Newer</Link> : <span />}
          <span className="text-ink/65">Page {f.page} of {pages}</span>
          {f.page! < pages ? <Link href={`/admin/orders?${qs({ page: f.page! + 1 })}`} className="rounded-full bg-white px-4 py-2 font-semibold ring-1 ring-ink/15">Older →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
