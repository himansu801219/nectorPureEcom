import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageTitle, Stat } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { countAccounts, customerList } from "@/lib/admin/data";
import { count, fmtDate, rupees, waLink } from "@/lib/admin/format";

export const metadata: Metadata = { title: "Customers" };

const SORTS = { recent: "Latest order", spent: "Most spent", orders: "Most orders" } as const;
const field = "mt-1 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q ?? "").slice(0, 80);
  const sort = (Object.keys(SORTS).includes(String(sp.sort)) ? sp.sort : "recent") as keyof typeof SORTS;
  const [{ rows, all }, accounts] = await Promise.all([customerList(q, sort), countAccounts()]);
  const repeat = all.filter((c) => c.orders > 1).length;
  const spent = all.reduce((s, c) => s + c.spent, 0);
  const shown = rows.slice(0, 300);

  return (
    <>
      <PageTitle title="Customers" sub="Everyone who has paid for an order, grouped by mobile number." />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Paying customers" value={count(all.length)} />
        <Stat label="Ordered more than once" value={count(repeat)} hint={all.length ? `${Math.round((repeat / all.length) * 100)}% come back` : undefined} />
        <Stat label="Average spend per customer" value={rupees(all.length ? Math.round(spent / all.length) : 0)} />
        <Stat label="Website accounts" value={accounts === null ? "—" : count(accounts)} hint="People who signed in with email" />
      </div>

      <form method="get" className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10 md:grid-cols-4">
        <label className="col-span-2 text-sm font-semibold">
          Search
          <input name="q" defaultValue={q} maxLength={80} placeholder="Name, mobile, email or city" className={field} />
        </label>
        <label className="text-sm font-semibold">
          Sort by
          <select name="sort" defaultValue={sort} className={field}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-white">Show</button>
          <Link href="/admin/customers" className="rounded-full px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30">Clear</Link>
        </div>
      </form>

      {shown.length === 0 ? (
        <Empty>No paying customers {q ? "match this search" : "yet"}.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-ink/10">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-leaf text-xs uppercase tracking-wide text-forest-deep">
              <tr>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Place</th>
                <th className="px-3 py-2.5 text-right">Orders</th>
                <th className="px-3 py-2.5 text-right">Spent</th>
                <th className="px-3 py-2.5">First order</th>
                <th className="px-3 py-2.5">Latest order</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {shown.map((c) => (
                <tr key={c.phone} className="hover:bg-cream">
                  <td className="px-3 py-2.5">
                    <Link href={`/admin/orders?q=${c.phone}`} className="font-semibold text-forest underline-offset-2 hover:underline">{c.name}</Link>
                    <span className="block text-xs text-ink/55">{c.phone}{c.email ? ` · ${c.email}` : ""}</span>
                  </td>
                  <td className="px-3 py-2.5 text-ink/75">{c.city}, {c.state}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.orders}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{rupees(c.spent)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink/70">{fmtDate(c.first)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink/70">{fmtDate(c.last)}</td>
                  <td className="px-3 py-2.5">
                    <a href={waLink(c.phone)} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-forest underline">WhatsApp</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > shown.length && <p className="p-3 text-sm text-ink/60">Showing the first {shown.length} of {rows.length}. Search to find others.</p>}
        </div>
      )}
      <p className="mt-4 text-xs text-ink/60">
        Privacy (DPDP Act): use these details only to serve these orders. Don&apos;t send offers unless the customer agreed to receive them.
      </p>
    </>
  );
}
