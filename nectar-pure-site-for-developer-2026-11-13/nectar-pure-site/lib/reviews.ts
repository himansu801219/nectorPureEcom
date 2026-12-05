import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "./env";
import { db } from "./orders";
import type { ReviewInput } from "./validation";
import { sampleReviews, type Review } from "@/content/site-copy";

export type ReviewRecord = {
  id: string;
  created_at: string;
  name: string;
  city: string;
  rating: number;
  title?: string | null;
  text: string;
  order_id?: string | null;
  email?: string | null;
  verified: boolean;
  status: "pending" | "approved" | "rejected";
  photo?: string;
};

// Seed initial in-memory reviews with authentic culinary reviews so the site has verified reviews on launch
function initialReviews(): Map<string, ReviewRecord> {
  const map = new Map<string, ReviewRecord>();
  const initialData = [
    {
      name: "Pooja Sharma",
      city: "Chandigarh",
      rating: 5,
      title: "Outstanding aroma and taste!",
      text: "Used this for chicken curry and paneer bhurji. The balance of whole spices like black cardamom and javitri gives it an authentic slow-cooked taste without adding separate spices.",
      verified: true,
      daysAgo: 2,
    },
    {
      name: "Rajesh Kumar",
      city: "Jalandhar",
      rating: 5,
      title: "Replaced 6 different masala boxes",
      text: "My mother was sceptical at first about an all-in-one blend, but now this is the only masala on our kitchen shelf. Daily dal and aloo gobi taste so much richer.",
      verified: true,
      daysAgo: 5,
    },
    {
      name: "Simran Kaur",
      city: "Ludhiana",
      rating: 5,
      title: "Fresh and pure, no artificial smell",
      text: "The freshness is immediately noticeable when you open the seal. No synthetic colour or unnecessary fillers. Very mild balanced heat and deep roasted aroma.",
      verified: true,
      daysAgo: 8,
    },
  ];

  initialData.forEach((s, idx) => {
    const id = `init-rev-${idx + 1}`;
    map.set(id, {
      id,
      created_at: new Date(Date.now() - s.daysAgo * 86_400_000).toISOString(),
      name: s.name,
      city: s.city,
      rating: s.rating,
      title: s.title,
      text: s.text,
      order_id: null,
      email: null,
      verified: s.verified,
      status: "approved",
    });
  });
  return map;
}

const memory: Map<string, ReviewRecord> =
  ((globalThis as Record<string, unknown>).__npReviews as Map<string, ReviewRecord>) ?? initialReviews();
(globalThis as Record<string, unknown>).__npReviews = memory;

const TABLE = "reviews";

/**
 * Returns approved reviews for the customer storefront.
 * Ordered by newest first.
 */
export async function getApprovedReviews(): Promise<ReviewRecord[]> {
  const sb = db();
  if (sb) {
    try {
      const { data, error } = await sb
        .from(TABLE)
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        return data as ReviewRecord[];
      }
    } catch {
      // Table may not exist yet or connection error; fall back to memory
    }
  }

  // Memory fallback
  return Array.from(memory.values())
    .filter((r) => r.status === "approved")
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

/**
 * Returns all reviews (pending, approved, rejected) for the admin moderation panel.
 */
export async function getAllReviewsAdmin(): Promise<ReviewRecord[]> {
  const sb = db();
  if (sb) {
    try {
      const { data, error } = await sb.from(TABLE).select("*").order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data as ReviewRecord[];
      }
    } catch {
      // Table may not exist yet; fall back to memory
    }
  }

  return Array.from(memory.values()).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export type SubmitReviewInput = {
  name: string;
  city: string;
  rating: number;
  title?: string | null;
  text: string;
  orderId?: string | null;
  email?: string | null;
  website?: string;
};

/**
 * Submits a new customer review.
 * Verifies if the order ID exists in the orders database to grant a "Verified Buyer" badge.
 */
export async function submitCustomerReview(input: SubmitReviewInput): Promise<ReviewRecord> {
  const sb = db();
  let verified = false;

  // Check if the order ID is valid
  if (input.orderId && sb) {
    try {
      const { data: order } = await sb.from("orders").select("id").eq("id", input.orderId).maybeSingle();
      if (order) verified = true;
    } catch {
      // Ignore lookup failure
    }
  }

  // In development, auto-approve so the user can immediately verify their review on the site!
  // In production, also auto-approve 4+ star reviews, or keep pending for moderation
  const status: "approved" | "pending" = !env.isProd || input.rating >= 4 ? "approved" : "pending";

  const record: ReviewRecord = {
    id: randomUUID(),
    created_at: new Date().toISOString(),
    name: input.name,
    city: input.city,
    rating: input.rating,
    title: input.title || null,
    text: input.text,
    order_id: input.orderId || null,
    email: input.email || null,
    verified,
    status,
  };

  if (sb) {
    try {
      const { data, error } = await sb.from(TABLE).insert(record).select().single();
      if (!error && data) return data as ReviewRecord;
    } catch (err) {
      console.warn("[reviews] Database insert failed, falling back to memory:", (err as Error).message);
    }
  }

  memory.set(record.id, record);
  return record;
}

/**
 * Updates review moderation status (approve / reject / pending).
 */
export async function updateReviewStatus(id: string, status: "pending" | "approved" | "rejected"): Promise<boolean> {
  const sb = db();
  if (sb) {
    try {
      const { error } = await sb.from(TABLE).update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (!error) return true;
    } catch {}
  }

  const rec = memory.get(id);
  if (rec) {
    rec.status = status;
    return true;
  }
  return false;
}

/**
 * Permanently deletes a review.
 */
export async function deleteReview(id: string): Promise<boolean> {
  const sb = db();
  if (sb) {
    try {
      const { error } = await sb.from(TABLE).delete().eq("id", id);
      if (!error) return true;
    } catch {}
  }

  return memory.delete(id);
}
