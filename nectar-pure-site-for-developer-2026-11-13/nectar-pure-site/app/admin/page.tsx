import type { Metadata } from "next";
import Link from "next/link";
import { BarChart, Card, Delta, Empty, PageTitle, PayBadge, RankList, ShipBadge, Stat } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { dashboardStats, RANGES, type RangeKey } from "@/lib/admin/data";
import { ago, change, count, FULFILMENT_LABEL, fmtDate, rupees, waLink } from "@/lib/admin/format";
import { countNewMessages } from "@/lib/messages";
import { fetchInventoryItems } from "@/lib/inventory";
import type { FulfilmentStatus } from "@/lib/orders";

export const metadata: Metadata = { title: { absolute: "Dashboard · Admin · Nectar Pure" } };

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const raw = (await searchParams).range;
  const range = (RANGES.some((r) => r.key === raw) ? raw : "30d") as RangeKey;
  const [s, newMessagesCount, invItems] = await Promise.all([
    dashboardStats(range),
    countNewMessages().catch(() => 0),
    fetchInventoryItems().catch(() => []),
  ]);
  const masterInv = invItems.find((i) => i.id === "pouch-250g");
  const masterStock = masterInv?.stock ?? 0;
  const isStockLow = masterInv ? masterStock <= masterInv.low_stock_threshold : false;
  const isStockOut = masterInv ? masterStock <= 0 || !masterInv.in_stock : false;
  const rangeLabel = RANGES.find((r) => r.key === range)!.label;
  const period = s.fromDay ? `${fmtDate(`${s.fromDay}T00:00:00+05:30`)} – ${fmtDate(`${s.toDay}T12:00:00+05:30`)}` : "since the first order";

  return (
    <>
      <PageTitle
        title="Dashboard"
        sub={`${rangeLabel}: ${period} (Indian time). Paid orders only, unless it says otherwise.`}
        actions={
          <nav aria-label="Period" className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-ink/10">
            {RANGES.map((r) => (
              <Link
                key={r.key}
                href={`/admin?range=${r.key}`}
                aria-current={r.key === range ? "true" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${r.key === range ? "bg-forest text-white" : "text-ink/75 hover:bg-leaf"}`}
              >
                {r.label}
              </Link>
            ))}
          </nav>
        }
      />

      {s.testData && (
        <p className="mb-4 rounded-xl bg-leaf px-4 py-2 text-sm text-forest-deep">
          On your computer this shows test orders. On the live site, test orders are left out of every number.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={rupees(s.revenue)} hint={<Delta pct={change(s.revenue, s.previous?.revenue)} />} tone="good" />
        <Stat label="Paid orders" value={count(s.paidOrders)} hint={<Delta pct={change(s.paidOrders, s.previous?.orders)} />} />
        <Stat label="Average order" value={rupees(s.avgOrder)} hint={`${count(s.pouches)} pouches · ${(s.pouches * 0.25).toLocaleString("en-IN")} kg sold`} />
        <Stat label="Buyers" value={count(s.buyers)} hint={`${count(s.repeatBuyers)} ${s.repeatBuyers === 1 ? "has" : "have"} ordered more than once`} />
        <Stat
          label="Waiting to ship (all time)"
          value={count(s.toShip)}
          hint="Paid, not yet shipped. Tap to see them"
          href="/admin/orders?ship=toship"
          tone={s.toShip > 0 ? "alert" : "plain"}
        />
        <Stat
          label="Unpaid checkouts"
          value={count(s.unpaid.pending + s.unpaid.failed)}
          hint={`${rupees(s.unpaid.value)} not paid · ${s.checkoutSuccess === null ? "no data" : `${s.checkoutSuccess}% of checkouts paid`}`}
          href="/admin/orders?pay=pending"
        />
        <Stat label="Refunded" value={rupees(s.refunded.revenue)} hint={`${count(s.refunded.orders)} order${s.refunded.orders === 1 ? "" : "s"}`} />
        <Stat
          label="Physical stock"
          value={`${count(masterStock)} pouches`}
          hint={isStockOut ? "Sold out! Tap to restock" : isStockLow ? "Low stock warning! Tap to restock" : `${(masterStock * 0.25).toLocaleString("en-IN")} kg available`}
          href="/admin/inventory"
          tone={isStockOut || isStockLow ? "alert" : "good"}
        />
        <Stat label="New messages" value={count(newMessagesCount)} hint="From the contact form" href="/admin/messages" tone={newMessagesCount > 0 ? "alert" : "plain"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title={`Sales ${s.series.length > 1 && s.series[0].key.length === 7 ? "by month" : "by day"}`} className="lg:col-span-2">
          {s.paidOrders ? (
            <BarChart data={s.series.map((d) => ({ label: d.label, value: d.revenue, sub: `${d.orders} order${d.orders === 1 ? "" : "s"}` }))} />
          ) : (
            <p className="text-sm text-ink/60">No paid orders in this period yet.</p>
          )}
          {s.manualShare.orders > 0 && (
            <p className="mt-2 text-xs text-ink/65">
              Includes {count(s.manualShare.orders)} WhatsApp / manual orders worth {rupees(s.manualShare.revenue)}.
            </p>
          )}
        </Card>
        <Card title="Order progress (paid orders in this period)">
          <ul className="space-y-2">
            {(["new", "packed", "shipped", "delivered", "cancelled"] as FulfilmentStatus[]).map((k) => (
              <li key={k}>
                <Link href={`/admin/orders?ship=${k}&pay=paid`} className="flex items-center justify-between rounded-xl px-3 py-2 ring-1 ring-ink/10 hover:bg-leaf">
                  <ShipBadge s={k} />
                  <span className="font-display text-lg font-bold tabular-nums">{count(s.pipeline[k])}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink/60">&ldquo;{FULFILMENT_LABEL.new}&rdquo; means paid and waiting for you to pack it.</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card title="Pack sizes sold">
          <RankList rows={s.packMix.map((p) => ({ name: p.name, value: p.revenue, sub: `${p.qty} sold` }))} />
        </Card>
        <Card title="Top states">
          <RankList rows={s.states.map((r) => ({ name: r.name, value: r.revenue, sub: `${r.orders} order${r.orders === 1 ? "" : "s"}` }))} />
        </Card>
        <Card title="Top cities">
          <RankList rows={s.cities.map((r) => ({ name: r.name, value: r.revenue, sub: `${r.orders} order${r.orders === 1 ? "" : "s"}` }))} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Latest orders" action={<Link href="/admin/orders" className="text-sm font-semibold text-forest underline">All orders</Link>}>
          {s.recent.length ? (
            <ul className="divide-y divide-ink/10">
              {s.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:bg-cream">
                    <span>
                      <span className="font-mono text-sm font-semibold">{o.id}</span> <span className="text-ink/80">{o.customer_name}</span>
                      <span className="block text-xs text-ink/55">{ago(o.created_at)} · {o.address?.city}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{rupees(o.total)}</span>
                      <PayBadge s={o.payment_status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No orders yet.</Empty>
          )}
        </Card>
        <Card title="Follow up: started checkout but didn't pay (last 7 days)">
          {s.followUp.length ? (
            <ul className="divide-y divide-ink/10">
              {s.followUp.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    <Link href={`/admin/orders/${o.id}`} className="font-semibold underline-offset-2 hover:underline">{o.customer_name}</Link>
                    <span className="block text-xs text-ink/55">{rupees(o.total)} · {ago(o.created_at)} · {o.address?.city}</span>
                  </span>
                  <a
                    href={waLink(o.phone, `Hi ${o.customer_name.split(" ")[0]}, this is Nectar Pure. We saw your order ${o.id} for All-in-1 Masala wasn't completed. Can we help you finish it?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-forest px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    WhatsApp
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/60">Nobody to follow up right now.</p>
          )}
          <p className="mt-2 text-xs text-ink/60">Only message people who gave their number for this order, and stop if they ask you to.</p>
        </Card>
      </div>
    </>
  );
}
