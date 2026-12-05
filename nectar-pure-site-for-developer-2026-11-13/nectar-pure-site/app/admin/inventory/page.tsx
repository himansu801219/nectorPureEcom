import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageTitle, Stat } from "@/components/admin/ui";
import { InventoryActions } from "@/components/admin/InventoryActions";
import { requireAdmin } from "@/lib/admin/auth";
import { fetchOrders } from "@/lib/admin/data";
import { count, fmtDateTime } from "@/lib/admin/format";
import { fetchInventoryItems, fetchInventoryLogs } from "@/lib/inventory";
import { PACKS } from "@/lib/products";

export const metadata: Metadata = { title: { absolute: "Inventory & Stock · Admin · Nectar Pure" } };

export default async function InventoryPage() {
  await requireAdmin();

  const [items, logs, orders] = await Promise.all([
    fetchInventoryItems(),
    fetchInventoryLogs(50),
    fetchOrders().catch(() => []),
  ]);

  const master = items.find((i) => i.id === "pouch-250g") ?? items[0] ?? {
    id: "pouch-250g",
    name: "All-in-1 Masala 250 g Pouch",
    sku: "NP-POUCH-250G",
    stock: 0,
    low_stock_threshold: 20,
    in_stock: true,
  };

  // Calculate reserved pouches waiting to ship
  const waitingToShip = orders.filter((o) => o.payment_status === "paid" && (o.fulfilment_status === "new" || o.fulfilment_status === "packed"));
  const reservedPouches = waitingToShip.reduce((sum, o) => sum + (o.pouches || 0), 0);
  const availableToSell = Math.max(0, master.stock - reservedPouches);

  const isLowStock = master.stock <= master.low_stock_threshold;
  const isOutOfStock = master.stock <= 0 || !master.in_stock;

  return (
    <>
      <PageTitle
        title="Inventory & Stock Management"
        sub="Monitor physical warehouse inventory of 250 g masala pouches, manage production batches, and update pack availability."
        actions={
          <Link
            href="/admin/orders?ship=toship"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30 transition hover:bg-leaf"
          >
            Orders waiting to ship ({count(waitingToShip.length)})
          </Link>
        }
      />

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Physical Stock (Warehouse)"
          value={`${count(master.stock)} pouches`}
          hint={`${(master.stock * 0.25).toLocaleString("en-IN")} kg finished masala`}
          tone={isOutOfStock ? "alert" : isLowStock ? "alert" : "good"}
        />
        <Stat
          label="Available to Sell"
          value={`${count(availableToSell)} pouches`}
          hint={reservedPouches > 0 ? `${count(reservedPouches)} reserved in open orders` : "No pending reservations"}
          tone={availableToSell <= master.low_stock_threshold ? "alert" : "good"}
        />
        <Stat
          label="Stock Status"
          value={isOutOfStock ? "Out of Stock" : isLowStock ? "Low Stock Alert" : "In Stock"}
          hint={isLowStock ? `At or below alert limit (${master.low_stock_threshold})` : "Healthy inventory levels"}
          tone={isOutOfStock || isLowStock ? "alert" : "good"}
        />
        <Stat
          label="Low Stock Threshold"
          value={`${master.low_stock_threshold} pouches`}
          hint="Alert triggered when stock reaches this count"
        />
      </div>

      {/* Pack Size Capacity Breakdown */}
      <div className="mt-4">
        <Card title="Current Pack Breakdown (Packable from Available Stock)">
          <p className="mb-4 text-xs text-ink/65">
            Since Nectar Pure All-in-1 Masala is packaged in 250 g pouches, your {count(availableToSell)} available pouches translate to the following maximum pack quantities:
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {PACKS.map((pack) => {
              const packItem = items.find((i) => i.id === pack.id);
              const isEnabled = packItem ? packItem.in_stock : true;
              const maxPacks = Math.floor(availableToSell / pack.packs);
              return (
                <div
                  key={pack.id}
                  className="rounded-2xl border border-ink/10 bg-leaf/40 p-4 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">{pack.label}</h3>
                      <p className="text-xs text-ink/65">{pack.sku} · {pack.netWeight}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        !isEnabled
                          ? "bg-purity-red/10 text-purity-red"
                          : maxPacks > 0
                          ? "bg-forest/10 text-forest"
                          : "bg-ink/10 text-ink/60"
                      }`}
                    >
                      {!isEnabled ? "Disabled" : maxPacks > 0 ? "In Stock" : "Sold Out"}
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-ink/60">Maximum deliverable:</p>
                    <p className="font-display text-2xl font-extrabold text-forest tabular-nums">
                      {count(maxPacks)} {maxPacks === 1 ? "pack" : "packs"}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-ink/65">Requires {pack.packs} × 250 g {pack.packs === 1 ? "pouch" : "pouches"} per unit</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Stock Management Controls (Restock / Recount / Damage / Settings) */}
      <div className="mt-4">
        <Card title="Stock Operations &amp; Adjustments">
          <InventoryActions
            items={items}
            masterStock={master.stock}
            lowStockThreshold={master.low_stock_threshold}
          />
        </Card>
      </div>

      {/* Inventory Movement History Log */}
      <div className="mt-4">
        <Card title="Stock Movement History (Last 50 Events)">
          {logs.length === 0 ? (
            <p className="text-sm text-ink/60">No stock movements recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-xs font-bold uppercase tracking-wider text-ink/60">
                    <th className="pb-3 pr-4">Date &amp; Time (IST)</th>
                    <th className="pb-3 pr-4">Reason / Activity</th>
                    <th className="pb-3 pr-4 text-right">Change</th>
                    <th className="pb-3 pr-4 text-right">Balance</th>
                    <th className="pb-3 pr-4">Reference</th>
                    <th className="pb-3 pr-4">By</th>
                    <th className="pb-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {logs.map((log) => {
                    const isPositive = log.change > 0;
                    const isNeutral = log.change === 0;
                    return (
                      <tr key={log.id} className="hover:bg-leaf/30 transition">
                        <td className="py-3 pr-4 whitespace-nowrap text-xs text-ink/75">
                          {fmtDateTime(log.at)}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-ink">
                          {log.reason}
                        </td>
                        <td
                          className={`py-3 pr-4 text-right font-display font-bold tabular-nums whitespace-nowrap ${
                            isNeutral
                              ? "text-ink/60"
                              : isPositive
                              ? "text-forest"
                              : "text-purity-red"
                          }`}
                        >
                          {isPositive ? `+${log.change}` : log.change}
                        </td>
                        <td className="py-3 pr-4 text-right font-display font-extrabold text-ink tabular-nums whitespace-nowrap">
                          {log.balance}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-xs">
                          {log.reference ? (
                            log.reference.startsWith("NP-") ? (
                              <Link
                                href={`/admin/orders/${log.reference.replace(/-restore$/, "")}`}
                                className="font-semibold text-forest underline hover:text-forest-deep"
                              >
                                {log.reference}
                              </Link>
                            ) : (
                              <span className="font-medium text-ink/80">{log.reference}</span>
                            )
                          ) : (
                            <span className="text-ink/40">—</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-xs text-ink/70">
                          {log.admin_email ? log.admin_email.split("@")[0] : "System"}
                        </td>
                        <td className="py-3 text-xs text-ink/65 max-w-xs truncate">
                          {log.note || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
