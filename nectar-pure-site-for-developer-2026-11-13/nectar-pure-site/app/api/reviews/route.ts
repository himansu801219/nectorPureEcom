import type { NextRequest } from "next/server";
import { guardPost, json, fail } from "@/lib/http";
import { getApprovedReviews, submitCustomerReview } from "@/lib/reviews";
import { reviewSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    const list = await getApprovedReviews();
    const count = list.length;
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    const average = count > 0 ? Number((sum / count).toFixed(1)) : 5.0;

    return json({
      ok: true,
      reviews: list,
      stats: { count, average },
    });
  } catch (err) {
    console.error("[api/reviews GET]", (err as Error).message);
    return fail("Couldn't load reviews.", 500);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "reviews", 10, 60_000);
  if (guard.error) return guard.error;

  const parsed = reviewSchema.safeParse(guard.body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Please check your review details.";
    return fail(firstError, 422);
  }

  try {
    const review = await submitCustomerReview(parsed.data);
    return json({
      ok: true,
      message: "Thank you! Your review has been submitted successfully.",
      review,
    });
  } catch (err) {
    console.error("[api/reviews POST]", (err as Error).message);
    return fail("Couldn't submit your review. Please try again.", 500);
  }
}
