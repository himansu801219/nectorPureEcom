import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { account } from "@/content/site-copy";
import { features } from "@/lib/env";
import { currentCustomer } from "@/lib/account";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
  alternates: { canonical: "/account" },
};

export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const isCheckout = sp?.next === "checkout";
  const customer = await currentCustomer();

  if (isCheckout && customer) {
    redirect("/checkout");
  }

  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-2xl">
        <h1 className="text-display">{isCheckout ? "Sign in to order" : account.title}</h1>
        <p className="mt-3 text-lead text-ink/75">
          {isCheckout
            ? "Sign in or enter your email to proceed to checkout. Your items are saved in your cart."
            : account.intro}
        </p>
        <AccountClient enabled={features.accounts} isCheckoutNext={isCheckout} />
      </div>
    </section>
  );
}
