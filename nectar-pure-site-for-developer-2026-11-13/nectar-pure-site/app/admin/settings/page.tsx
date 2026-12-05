import type { Metadata } from "next";
import { SignOutEverywhere } from "@/components/admin/SignOutEverywhere";
import { Card, PageTitle } from "@/components/admin/ui";
import { openTestMode, requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime } from "@/lib/admin/format";
import { env, features, razorpayMode } from "@/lib/env";
import { turnstileEnabled } from "@/lib/turnstile";

export const metadata: Metadata = { title: "Settings" };

const Row = ({ ok, name, on, off }: { ok: boolean; name: string; on: string; off: string }) => (
  <li className="flex items-start gap-3 py-2.5">
    <span aria-hidden="true" className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? "bg-forest text-white" : "bg-purity-red/15 text-purity-red"}`}>{ok ? "✓" : "!"}</span>
    <span>
      <span className="font-semibold">{name}</span>
      <span className="block text-sm text-ink/70">{ok ? on : off}</span>
    </span>
  </li>
);

const LINKS = [
  ["Razorpay dashboard (payments, refunds, settlements)", "https://dashboard.razorpay.com"],
  ["Supabase (raw order database)", "https://supabase.com/dashboard"],
  ["Shiprocket (couriers)", "https://app.shiprocket.in"],
  ["Resend (emails sent)", "https://resend.com/emails"],
  ["Cloudflare (website, keys, security)", "https://dash.cloudflare.com"],
  ["Google Search Console (search and speed)", "https://search.google.com/search-console"],
] as const;

export default async function SettingsPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageTitle title="Settings and health" sub="What is connected. Keys themselves are never shown here: they live in Cloudflare's settings." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Connected services">
          <ul className="divide-y divide-ink/10">
            <Row ok={features.onlinePayments} name={`Razorpay payments${features.onlinePayments ? ` (${razorpayMode === "live" ? "LIVE: real money" : "test mode"})` : ""}`} on="Customers can pay on the website." off="Not connected: the Pay button is off and customers are sent to WhatsApp." />
            <Row ok={features.database} name="Supabase order database" on="Orders, customers and messages are saved." off={env.isProd ? "Not connected: the website refuses orders." : "Not connected: using a temporary store on this computer."} />
            <Row ok={features.email} name="Resend email" on="Order emails and sign-in codes are sent." off="Not connected: no emails go out." />
            <Row ok={features.delivery} name="Shiprocket delivery" on="Couriers are booked automatically after payment." off="Not connected: book couriers by hand." />
            <Row ok={turnstileEnabled()} name="Cloudflare Turnstile" on="Forms are protected from bots." off="Not set: forms rely on rate limits and the hidden bot trap only." />
          </ul>
        </Card>

        <Card title="Admin access">
          <p className="text-sm">You are signed in as <strong>{admin.email}</strong> until {fmtDateTime(admin.expiresAt)} (sessions last 12 hours).</p>
          <p className="mt-3 text-sm font-semibold">People who can sign in (ADMIN_EMAILS):</p>
          {openTestMode() ? (
            <p className="text-sm text-purity-red">Test mode on this computer: anyone. Set ADMIN_EMAILS before going live.</p>
          ) : (
            <ul className="mt-1 list-disc pl-5 text-sm">
              {env.adminEmails.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          <p className="mt-3 text-sm text-ink/70">
            To add or remove someone, change ADMIN_EMAILS in Cloudflare (Workers &amp; Pages → nectar-pure → Settings → Variables and Secrets). Someone removed from the list is locked out at once, even if they are signed in.
          </p>
          <div className="mt-4"><SignOutEverywhere /></div>
        </Card>

        <Card title="Useful links" className="lg:col-span-2">
          <ul className="grid gap-2 sm:grid-cols-2">
            {LINKS.map(([label, href]) => (
              <li key={href}><a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline">{label} ↗</a></li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
