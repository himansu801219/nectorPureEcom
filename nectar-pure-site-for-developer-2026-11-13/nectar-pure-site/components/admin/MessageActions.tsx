"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MessageStatus } from "@/lib/messages";

const btn = "rounded-full px-3 py-1.5 text-sm font-semibold ring-1 disabled:opacity-60";

export function MessageActions({ id, status }: { id: string; status: MessageStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (action: MessageStatus | "delete") => {
    if (action === "delete" && !window.confirm("Delete this message for good?")) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/messages/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }).catch(() => null);
    setBusy(false);
    if (res?.status === 401) window.location.href = "/admin/login";
    else if (res?.ok) router.refresh();
    else setError("Couldn't save. Please try again.");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "replied" && <button type="button" disabled={busy} onClick={() => act("replied")} className={`${btn} bg-forest text-white ring-forest`}>Mark replied</button>}
      {status !== "archived" && <button type="button" disabled={busy} onClick={() => act("archived")} className={`${btn} bg-white text-forest ring-forest/30`}>Archive</button>}
      {status !== "new" && <button type="button" disabled={busy} onClick={() => act("new")} className={`${btn} bg-white text-forest ring-forest/30`}>Mark unread</button>}
      <button type="button" disabled={busy} onClick={() => act("delete")} className={`${btn} bg-white text-purity-red ring-purity-red/30`}>Delete</button>
      {error && <span role="alert" className="text-sm text-purity-red">{error}</span>}
    </div>
  );
}
