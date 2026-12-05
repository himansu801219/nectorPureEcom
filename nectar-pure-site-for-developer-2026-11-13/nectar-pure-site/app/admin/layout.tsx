import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { currentAdmin, openTestMode } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Nectar Pure" },
  robots: { index: false, follow: false, nocache: true },
};

// Note: this layout only draws the navigation. Every admin page and every admin API
// checks the sign-in itself, so nothing depends on the layout for security.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await currentAdmin();
  return (
    <div className="min-h-svh bg-cream text-ink">
      {admin && <AdminNav email={admin.email} />}
      {openTestMode() && (
        <p className="bg-purity-red px-4 py-1.5 text-center text-xs font-semibold text-white print:hidden">
          Test mode on your computer: any email can sign in and data disappears when the site stops. On the live site only ADMIN_EMAILS can sign in.
        </p>
      )}
      <main id="main" className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
