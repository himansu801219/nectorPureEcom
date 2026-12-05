"use client";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { ReviewRecord } from "@/lib/reviews";

export function AdminReviewsClient({ initialReviews }: { initialReviews: ReviewRecord[] }) {
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [search, setSearch] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New review form state
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newTitle, setNewTitle] = useState("");
  const [newText, setNewText] = useState("");
  const [newOrderId, setNewOrderId] = useState("");
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const approvedCount = reviews.filter((r) => r.status === "approved").length;
  const rejectedCount = reviews.filter((r) => r.status === "rejected").length;
  const avgRating =
    approvedCount > 0
      ? (
          reviews.filter((r) => r.status === "approved").reduce((acc, r) => acc + r.rating, 0) /
          approvedCount
        ).toFixed(1)
      : "5.0";

  const filtered = reviews.filter((r) => {
    if (filter !== "all" && r.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = r.name.toLowerCase().includes(q);
      const matchCity = r.city.toLowerCase().includes(q);
      const matchText = r.text.toLowerCase().includes(q);
      const matchOrder = r.order_id?.toLowerCase().includes(q);
      return matchName || matchCity || matchText || matchOrder;
    }
    return true;
  });

  const handleStatusChange = async (id: string, newStatus: "pending" | "approved" | "rejected") => {
    setActionBusy(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", id, status: newStatus }),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
        );
      } else {
        alert("Failed to update review status.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setActionBusy(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this review permanently?")) return;
    setActionBusy(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      } else {
        alert("Failed to delete review.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setActionBusy(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim() || !newCity.trim() || !newText.trim()) {
      setFormError("Name, city, and review text are required.");
      return;
    }

    setFormBusy(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: newName.trim(),
          city: newCity.trim(),
          rating: newRating,
          title: newTitle.trim(),
          text: newText.trim(),
          orderId: newOrderId.trim().toUpperCase(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setShowAddModal(false);
        setNewName("");
        setNewCity("");
        setNewTitle("");
        setNewText("");
        setNewOrderId("");
      } else {
        setFormError(data.error || "Failed to create review.");
      }
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setFormBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
          <p className="text-sm font-semibold text-ink/65">Total Reviews</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">{reviews.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-forest/30">
          <p className="text-sm font-semibold text-ink/65">Live on Storefront</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-forest">{approvedCount}</p>
        </div>
        <div
          className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ${
            pendingCount > 0 ? "ring-amber-500/50 bg-amber-50/20" : "ring-ink/10"
          }`}
        >
          <p className="text-sm font-semibold text-ink/65">Pending Moderation</p>
          <p
            className={`mt-1 font-display text-2xl font-extrabold ${
              pendingCount > 0 ? "text-amber-600" : "text-ink"
            }`}
          >
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
          <p className="text-sm font-semibold text-ink/65">Average Rating</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-amber-500">★ {avgRating}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                filter === tab
                  ? "bg-forest text-white shadow-xs"
                  : "bg-cream text-ink/75 hover:bg-leaf hover:text-forest"
              }`}
            >
              {tab === "all"
                ? `All (${reviews.length})`
                : tab === "pending"
                ? `Pending (${pendingCount})`
                : tab === "approved"
                ? `Approved (${approvedCount})`
                : `Rejected (${rejectedCount})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search reviews..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border-0 bg-cream/70 px-3.5 py-1.5 text-sm ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-forest md:w-64"
          />
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="shrink-0 rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-white transition hover:bg-forest-deep"
          >
            + Add Review
          </button>
        </div>
      </div>

      {/* Reviews Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-ink/10">
          <p className="text-base font-semibold text-ink/70">No reviews match your current filter.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-ink/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-leaf text-xs uppercase tracking-wide text-forest-deep">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Review</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {filtered.map((rev) => (
                <tr key={rev.id} className="hover:bg-cream/40">
                  <td className="px-4 py-3.5 align-top">
                    <p className="font-bold text-ink">{rev.name}</p>
                    <p className="text-xs text-ink/60">{rev.city}</p>
                    <p className="mt-1 text-[11px] text-ink/40">
                      {new Date(rev.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <span>{"★".repeat(rev.rating)}</span>
                      <span className="text-ink/30">{"★".repeat(5 - rev.rating)}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top max-w-md">
                    {rev.title && (
                      <p className="font-bold text-ink text-sm mb-0.5">“{rev.title}”</p>
                    )}
                    <p className="text-ink/80 text-xs sm:text-sm leading-relaxed">{rev.text}</p>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    {rev.order_id ? (
                      <span className="inline-block font-mono text-xs font-semibold text-forest">
                        {rev.order_id}
                      </span>
                    ) : (
                      <span className="text-ink/40 text-xs">—</span>
                    )}
                    {rev.verified && (
                      <span className="mt-1 block text-[10px] font-bold text-emerald-700">
                        ✓ Verified Buyer
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        rev.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : rev.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {rev.status.toUpperCase()}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top text-right space-x-1.5 whitespace-nowrap">
                    {rev.status !== "approved" && (
                      <button
                        type="button"
                        disabled={actionBusy === rev.id}
                        onClick={() => handleStatusChange(rev.id, "approved")}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
                    {rev.status !== "rejected" && (
                      <button
                        type="button"
                        disabled={actionBusy === rev.id}
                        onClick={() => handleStatusChange(rev.id, "rejected")}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionBusy === rev.id}
                      onClick={() => handleDelete(rev.id)}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manual Add Review Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-display font-extrabold text-ink">Add Review Manually</h3>
            <p className="mt-1 text-xs text-ink/70">
              Useful for feedback received via WhatsApp, phone, or in-person.
            </p>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                  placeholder="e.g. Gurpreet Singh"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink">City / Town *</label>
                <input
                  type="text"
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                  placeholder="e.g. Amritsar"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink">Rating (1 to 5) *</label>
                <select
                  value={newRating}
                  onChange={(e) => setNewRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                >
                  <option value={5}>★★★★★ (5 Stars)</option>
                  <option value={4}>★★★★☆ (4 Stars)</option>
                  <option value={3}>★★★☆☆ (3 Stars)</option>
                  <option value={2}>★★☆☆☆ (2 Stars)</option>
                  <option value={1}>★☆☆☆☆ (1 Star)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink">Headline (Optional)</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                  placeholder="e.g. Loved the fragrance and taste"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink">Review Text *</label>
                <textarea
                  rows={3}
                  required
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                  placeholder="Review comments from customer..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink">Order ID (Optional)</label>
                <input
                  type="text"
                  value={newOrderId}
                  onChange={(e) => setNewOrderId(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-xl border border-ink/20 px-3 py-2 text-sm font-mono focus:border-forest focus:outline-none"
                  placeholder="e.g. NP-XXXXXX"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-rose-50 p-2 text-xs font-semibold text-rose-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-ink/75 hover:bg-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formBusy}
                  className="rounded-full bg-forest px-5 py-2 text-xs font-bold text-white hover:bg-forest-deep disabled:opacity-50"
                >
                  {formBusy ? "Saving…" : "Save & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
