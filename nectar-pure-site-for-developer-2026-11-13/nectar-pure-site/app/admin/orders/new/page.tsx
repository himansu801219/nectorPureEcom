import type { Metadata } from "next";
import Link from "next/link";
import { NewOrderForm } from "@/components/admin/NewOrderForm";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Add WhatsApp order" };

export default async function NewOrderPage() {
  await requireAdmin();
  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/orders" className="font-semibold text-forest underline">← All orders</Link></p>
      <PageTitle title="Add a WhatsApp or phone order" sub="Record orders taken outside the website, so every sale shows in the dashboard and the Excel download." />
      <NewOrderForm />
    </>
  );
}
