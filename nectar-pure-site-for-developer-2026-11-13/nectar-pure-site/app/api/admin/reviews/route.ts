import type { NextRequest } from "next/server";
import { z } from "zod";
import { adminPost } from "@/lib/admin/guard";
import { audit } from "@/lib/admin/audit";
import { fail, json } from "@/lib/http";
import { deleteReview, getAllReviewsAdmin, submitCustomerReview, updateReviewStatus } from "@/lib/reviews";

export const runtime = "nodejs";

const reviewActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("status"),
    id: z.string().min(1),
    status: z.enum(["pending", "approved", "rejected"]),
  }),
  z.object({
    action: z.literal("delete"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("create"),
    name: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(60),
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(120).optional().default(""),
    text: z.string().trim().min(5).max(1000),
    orderId: z.string().trim().optional().default(""),
  }),
]);

export async function GET(req: NextRequest) {
  const g = await adminPost(req);
  if (g.error) return g.error;

  try {
    const reviews = await getAllReviewsAdmin();
    return json({ ok: true, reviews });
  } catch (err) {
    console.error("[admin/reviews GET]", (err as Error).message);
    return fail("Couldn't load reviews.", 500);
  }
}

export async function POST(req: NextRequest) {
  const g = await adminPost(req);
  if (g.error) return g.error;

  const parsed = reviewActionSchema.safeParse(g.body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request", 422);

  const act = parsed.data;

  try {
    if (act.action === "status") {
      const ok = await updateReviewStatus(act.id, act.status);
      if (!ok) return fail("Review not found", 404);
      await audit(g.admin.email, "review_status_updated", act.id, { new_status: act.status });
      return json({ ok: true });
    }

    if (act.action === "delete") {
      const ok = await deleteReview(act.id);
      if (!ok) return fail("Review not found", 404);
      await audit(g.admin.email, "review_deleted", act.id, {});
      return json({ ok: true });
    }

    if (act.action === "create") {
      const review = await submitCustomerReview({
        name: act.name,
        city: act.city,
        rating: act.rating,
        title: act.title,
        text: act.text,
        orderId: act.orderId,
      });
      // Admin-created review is immediately approved
      await updateReviewStatus(review.id, "approved");
      await audit(g.admin.email, "review_created_manual", review.id, { name: act.name, rating: act.rating });
      return json({ ok: true, review });
    }

    return fail("Unknown action", 400);
  } catch (err) {
    console.error("[admin/reviews POST]", (err as Error).message);
    return fail("Operation failed.", 500);
  }
}
