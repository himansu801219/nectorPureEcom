import type { NextRequest } from "next/server";
import { customerFromRequest, publicCustomer } from "@/lib/account";
import { features } from "@/lib/env";
import { clientIp, edgeRateLimit, json, fail } from "@/lib/http";
import { findOrdersForCustomer } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Your own profile and orders. There is no ID to change: whose data it is comes from the session.
export async function GET(req: NextRequest) {
  if (!features.accounts) return fail("Accounts aren't available right now.", 503);
  const ip = clientIp(req);
  if (!rateLimit(`account:${ip}`, 60, 60_000).ok || !(await edgeRateLimit(`account:${ip}`))) return fail("Too many requests", 429);

  try {
    const customer = await customerFromRequest(req);
    if (!customer) return fail("Not signed in", 401);
    return json({ ok: true, customer: publicCustomer(customer), orders: await findOrdersForCustomer(customer.id) });
  } catch (err) {
    console.error("[account]", (err as Error).message);
    return fail("Couldn't load your account. Please try again.", 502);
  }
}
