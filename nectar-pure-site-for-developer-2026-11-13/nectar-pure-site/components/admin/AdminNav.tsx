"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/reviews", label: "Reviews" },
  // { href: "/admin/messages", label: "Messages" },
  { href: "/admin/activity", label: "Activity" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

  const signOut = async () => {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    window.location.href = "/admin/login";
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-forest-deep text-white print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        <Link href="/admin" className="font-display text-lg font-extrabold tracking-tight">
          Nectar Pure <span className="rounded-md bg-pure-green px-1.5 py-0.5 text-xs align-middle">ADMIN</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-white/70 sm:inline">{email}</span>
          <Link href="/" target="_blank" rel="noopener noreferrer" className="hidden rounded-full px-3 py-1.5 text-white/85 ring-1 ring-white/25 hover:bg-white/10 md:inline">
            View shop ↗
          </Link>
          <button type="button" onClick={signOut} disabled={busy} className="rounded-full bg-white px-3 py-1.5 font-semibold text-forest-deep disabled:opacity-60">
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
      <nav aria-label="Admin" className="mx-auto max-w-7xl overflow-x-auto px-2 md:px-4">
        <ul className="flex gap-1 pb-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active(l.href) ? "page" : undefined}
                className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition ${active(l.href) ? "bg-white text-forest-deep" : "text-white/85 hover:bg-white/10"
                  }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
