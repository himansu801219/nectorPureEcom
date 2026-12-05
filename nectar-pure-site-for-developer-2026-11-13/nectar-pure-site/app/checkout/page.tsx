import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { features } from "@/lib/env";
import { currentCustomer } from "@/lib/account";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
  alternates: { canonical: "/checkout" },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await currentCustomer();
  if (!customer && features.accounts) {
    redirect("/account?next=checkout");
  }

  return (
    <CheckoutClient
      onlineEnabled={features.onlinePayments}
      testPayments={features.testPayments}
      accounts={features.accounts}
      initialCustomer={customer}
    />
  );
}
