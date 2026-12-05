"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

const isAdmin = (path: string | null) => path === "/admin" || Boolean(path?.startsWith("/admin/"));

/**
 * The shop's header, footer, cart and cursor around every page, except the admin
 * panel (/admin), which has its own layout and must not load shop extras or analytics.
 */
export function SiteChrome({ header, footer, extras, children }: { header: ReactNode; footer: ReactNode; extras: ReactNode; children: ReactNode }) {
  if (isAdmin(usePathname())) return <>{children}</>;
  return (
    <>
      {header}
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      {footer}
      {extras}
    </>
  );
}

/** Renders its children on shop pages only (used for analytics). */
export function ShopOnly({ children }: { children: ReactNode }) {
  return isAdmin(usePathname()) ? null : <>{children}</>;
}
