import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageTitle } from "@/components/admin/ui";
import { listAudit } from "@/lib/admin/audit";
import { requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime } from "@/lib/admin/format";

export const metadata: Metadata = { title: "Activity" };

const LABEL: Record<string, string> = {
  login: "Signed in",
  login_failed: "Wrong or expired sign-in code",
  login_refused: "Sign-in asked for an email that isn't an admin",
  logout: "Signed out",
  logout_everywhere: "Signed out on all devices",
  order_status: "Changed delivery details",
  order_note: "Changed a note",
  order_refunded: "Marked an order refunded",
  order_paid_manual: "Marked an order paid (outside the website)",
  order_created_manual: "Added a WhatsApp / manual order",
  orders_export: "Downloaded orders (Excel)",
  message_status: "Changed a message's status",
  message_deleted: "Deleted a message",
};

export default async function ActivityPage() {
  await requireAdmin();
  const entries = await listAudit(300);
  return (
    <>
      <PageTitle title="Activity" sub="Every sign-in and every change made in the admin panel, newest first (last 300). Entries can't be edited or deleted here." />
      {entries.length === 0 ? (
        <Empty>Nothing yet.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-ink/10">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-leaf text-xs uppercase tracking-wide text-forest-deep">
              <tr>
                <th className="px-3 py-2.5">When (IST)</th>
                <th className="px-3 py-2.5">Who</th>
                <th className="px-3 py-2.5">What</th>
                <th className="px-3 py-2.5">On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {entries.map((e) => (
                <tr key={e.id} className={e.action.startsWith("login_") ? "bg-purity-red/5" : undefined}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink/70">{fmtDateTime(e.at)}</td>
                  <td className="px-3 py-2">{e.admin_email}</td>
                  <td className="px-3 py-2">
                    {LABEL[e.action] ?? e.action}
                    {e.action === "order_status" && e.details?.to ? <span className="text-ink/60"> → {String(e.details.to)}</span> : null}
                    {e.action === "orders_export" && typeof e.details?.rows === "number" ? <span className="text-ink/60"> ({e.details.rows} rows)</span> : null}
                    {typeof e.details?.ip === "string" ? <span className="block text-xs text-ink/50">IP {e.details.ip}</span> : null}
                  </td>
                  <td className="px-3 py-2">
                    {e.target && /^NP-/.test(e.target) ? <Link href={`/admin/orders/${e.target}`} className="font-mono text-forest underline">{e.target}</Link> : <span className="text-ink/50">{e.target ? "message" : "—"}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-ink/60">Rows in red are sign-in attempts that failed. Many of them from an IP you don&apos;t know may mean someone is trying to get in.</p>
    </>
  );
}
