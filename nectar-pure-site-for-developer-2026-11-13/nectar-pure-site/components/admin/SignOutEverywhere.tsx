"use client";
import { useState } from "react";

export function SignOutEverywhere() {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!window.confirm("Sign out on every phone and computer, including this one?")) return;
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ everywhere: true }) }).catch(() => null);
    window.location.href = "/admin/login";
  };
  return (
    <button type="button" onClick={go} disabled={busy} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-purity-red ring-1 ring-purity-red/30 disabled:opacity-60">
      {busy ? "Signing out…" : "Sign out on all devices"}
    </button>
  );
}
