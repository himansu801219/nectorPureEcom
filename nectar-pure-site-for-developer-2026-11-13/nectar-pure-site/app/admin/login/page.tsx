import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { currentAdmin } from "@/lib/admin/auth";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage() {
  if (await currentAdmin()) redirect("/admin");

  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="font-display text-3xl font-extrabold">Nectar Pure admin</h1>
      <p className="mt-2 text-ink/70">Orders, sales and customers. For the shop owner and staff only.</p>
      <div className="mt-6">
        {features.admin ? (
          <LoginForm />
        ) : (
          <div className="rounded-2xl bg-white p-6 ring-1 ring-purity-red/30">
            <h2 className="font-display text-lg font-bold">The admin panel isn&apos;t switched on yet</h2>
            {/* Deliberately doesn't say which setting is missing: this page is public. */}
            <p className="mt-2 text-ink/75">It needs the Supabase keys, the Resend email keys and ADMIN_EMAILS to be set in Cloudflare, followed by a redeploy. See ADMIN.md.</p>
          </div>
        )}
      </div>
    </div>
  );
}
