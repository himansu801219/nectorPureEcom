import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getAllReviewsAdmin } from "@/lib/reviews";
import { AdminReviewsClient } from "./AdminReviewsClient";

export const metadata: Metadata = { title: "Customer Reviews" };

export default async function AdminReviewsPage() {
  await requireAdmin();
  const reviews = await getAllReviewsAdmin();

  return (
    <>
      <PageTitle
        title="Customer Reviews"
        sub="Moderate customer feedback, approve verified buyer testimonials, or manually add WhatsApp feedback."
      />
      <AdminReviewsClient initialReviews={reviews} />
    </>
  );
}
