"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { InventoryItem } from "@/lib/inventory";
import { PACKS } from "@/lib/products";

const field =
  "mt-1 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";
const primary =
  "rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-deep disabled:opacity-60";
const secondary =
  "rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest ring-1 ring-forest/30 transition hover:bg-leaf disabled:opacity-60";
const danger =
  "rounded-full bg-purity-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60";

type Props = {
  items: InventoryItem[];
  masterStock: number;
  lowStockThreshold: number;
};

export function InventoryActions({ items, masterStock, lowStockThreshold }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"restock" | "recount" | "damage" | "settings">("restock");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async (body: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; balance?: number };
      setBusy(false);

      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (res.ok) {
        setMsg({
          ok: true,
          text: `${successMsg} New stock balance: ${data.balance ?? "updated"} pouches.`,
        });
        router.refresh();
      } else {
        setMsg({ ok: false, text: data.error || "Action failed. Please try again." });
      }
    } catch {
      setBusy(false);
      setMsg({ ok: false, text: "Network error. Please try again." });
    }
  };

  const handleRestock = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const qty = Number.parseInt(fd.get("qty") as string, 10);
    const ref = (fd.get("reference") as string)?.trim();
    const note = (fd.get("note") as string)?.trim();
    if (!qty || qty <= 0) return;
    void send({ action: "restock", qty, reference: ref || undefined, note: note || undefined }, "Restock recorded!");
    e.currentTarget.reset();
  };

  const handleRecount = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const qty = Number.parseInt(fd.get("qty") as string, 10);
    const note = (fd.get("note") as string)?.trim();
    if (Number.isNaN(qty) || qty < 0) return;
    if (!window.confirm(`Set physical stock count to exactly ${qty} pouches?`)) return;
    void send({ action: "set", qty, note: note || undefined }, "Physical audit count saved!");
    e.currentTarget.reset();
  };

  const handleDamage = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const qty = Number.parseInt(fd.get("qty") as string, 10);
    const reason = (fd.get("reason") as string)?.trim();
    const note = (fd.get("note") as string)?.trim();
    if (!qty || qty <= 0 || !reason) return;
    if (!window.confirm(`Write off ${qty} damaged pouches from stock?`)) return;
    void send({ action: "damage", qty, reason, note: note || undefined }, "Damaged stock deducted!");
    e.currentTarget.reset();
  };

  const handleThreshold = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const threshold = Number.parseInt(fd.get("threshold") as string, 10);
    if (!threshold || threshold <= 0) return;
    void send({ action: "threshold", threshold }, "Low stock threshold updated!");
  };

  const handleToggle = (targetId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    const name = items.find((i) => i.id === targetId)?.name ?? targetId;
    if (!window.confirm(`Change ${name} status to ${nextStatus ? "IN STOCK" : "OUT OF STOCK"}?`)) return;
    void send({ action: "toggle", targetId, inStock: nextStatus }, `${name} stock status updated!`);
  };

  return (
    <div className="space-y-4">
      {msg && (
        <p
          role="status"
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
            msg.ok ? "bg-leaf text-forest-deep" : "bg-purity-red/10 text-purity-red"
          }`}
        >
          {msg.text}
        </p>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ink/10 pb-3">
        <button
          type="button"
          onClick={() => setTab("restock")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
            tab === "restock" ? "bg-forest text-white" : "bg-white text-ink/75 ring-1 ring-ink/10 hover:bg-leaf"
          }`}
        >
          + Add New Stock (Restock)
        </button>
        <button
          type="button"
          onClick={() => setTab("recount")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
            tab === "recount" ? "bg-forest text-white" : "bg-white text-ink/75 ring-1 ring-ink/10 hover:bg-leaf"
          }`}
        >
          Set Audit Count
        </button>
        <button
          type="button"
          onClick={() => setTab("damage")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
            tab === "damage" ? "bg-purity-red text-white" : "bg-white text-ink/75 ring-1 ring-ink/10 hover:bg-leaf"
          }`}
        >
          Write Off Damaged / Loss
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
            tab === "settings" ? "bg-ink text-white" : "bg-white text-ink/75 ring-1 ring-ink/10 hover:bg-leaf"
          }`}
        >
          Pack Availability &amp; Thresholds
        </button>
      </div>

      {/* Tab 1: Restock Batch */}
      {tab === "restock" && (
        <form onSubmit={handleRestock} className="space-y-3">
          <p className="text-xs text-ink/70">
            Record a newly packaged production batch of All-in-1 Masala 250 g pouches. Stock will immediately increase across all pack sizes.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Pouches received (250 g units) *
              <input
                name="qty"
                type="number"
                min="1"
                max="100000"
                placeholder="e.g. 500"
                required
                className={field}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Batch or Lot reference
              <input
                name="reference"
                type="text"
                maxLength={40}
                placeholder="e.g. BATCH-2026-NOV-02"
                className={field}
              />
            </label>
          </div>
          <label className="block text-sm font-semibold text-ink">
            Note (optional)
            <input
              name="note"
              type="text"
              maxLength={200}
              placeholder="e.g. Packaging run completed in Purnea facility"
              className={field}
            />
          </label>
          <button type="submit" disabled={busy} className={primary}>
            {busy ? "Saving…" : "+ Add to Stock"}
          </button>
        </form>
      )}

      {/* Tab 2: Recount / Physical Audit */}
      {tab === "recount" && (
        <form onSubmit={handleRecount} className="space-y-3">
          <p className="text-xs text-ink/70">
            Use this after conducting a physical warehouse stocktake. This directly overrides the current stock balance ({masterStock} pouches).
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Exact physical pouch count *
              <input
                name="qty"
                type="number"
                min="0"
                max="100000"
                defaultValue={masterStock}
                required
                className={field}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Audit note
              <input
                name="note"
                type="text"
                maxLength={200}
                placeholder="e.g. End of month physical recount"
                className={field}
              />
            </label>
          </div>
          <button type="submit" disabled={busy} className={secondary}>
            {busy ? "Saving…" : "Update Stock to Physical Count"}
          </button>
        </form>
      )}

      {/* Tab 3: Damage / Write Off */}
      {tab === "damage" && (
        <form onSubmit={handleDamage} className="space-y-3">
          <p className="text-xs text-ink/70">
            Deduct pouches damaged during transit, sealing defects, or expired samples.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Quantity to write off (250 g pouches) *
              <input
                name="qty"
                type="number"
                min="1"
                max={masterStock}
                placeholder="e.g. 5"
                required
                className={field}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Reason *
              <select name="reason" required className={field}>
                <option value="Damaged pouch sealing">Damaged pouch sealing</option>
                <option value="Packaging tear in handling">Packaging tear in handling</option>
                <option value="Quality testing sample">Quality testing sample</option>
                <option value="Courier transit damage">Courier transit damage</option>
                <option value="Other loss">Other write-off</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-semibold text-ink">
            Details / Explanation
            <input
              name="note"
              type="text"
              maxLength={200}
              placeholder="e.g. Torn pouch during box handling"
              className={field}
            />
          </label>
          <button type="submit" disabled={busy} className={danger}>
            {busy ? "Writing off…" : "Deduct Damaged Stock"}
          </button>
        </form>
      )}

      {/* Tab 4: Settings & Pack Toggles */}
      {tab === "settings" && (
        <div className="space-y-5">
          <form onSubmit={handleThreshold} className="space-y-3 border-b border-ink/10 pb-4">
            <h3 className="font-display text-sm font-bold text-ink">Low Stock Warning Threshold</h3>
            <p className="text-xs text-ink/70">
              When physical warehouse stock falls to or below this quantity, the dashboard and storefront will trigger low-stock alerts.
            </p>
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-ink">
                Threshold:
                <input
                  name="threshold"
                  type="number"
                  min="1"
                  max="1000"
                  defaultValue={lowStockThreshold}
                  required
                  className={`${field} inline-block w-28 ml-2`}
                />
              </label>
              <button type="submit" disabled={busy} className={secondary}>
                Save Threshold
              </button>
            </div>
          </form>

          <div>
            <h3 className="font-display text-sm font-bold text-ink">Pack Size Overrides</h3>
            <p className="text-xs text-ink/70 mb-3">
              Enable or temporarily disable specific pack sizes on the website.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {PACKS.map((p) => {
                const item = items.find((i) => i.id === p.id);
                const active = item ? item.in_stock : true;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-ink/10"
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-ink">{p.label}</p>
                      <p className="text-xs text-ink/65">{p.sku}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggle(p.id, active)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        active
                          ? "bg-forest/10 text-forest hover:bg-forest hover:text-white"
                          : "bg-purity-red/10 text-purity-red hover:bg-purity-red hover:text-white"
                      }`}
                    >
                      {active ? "In Stock" : "Disabled"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
