import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { features } from "../env";
import { fail, guardPost } from "../http";
import { adminFromRequest, type AdminSession } from "./auth";

/**
 * Every admin change goes through this: admin panel switched on, request from this
 * website only, rate limit, JSON body size cap, and a valid admin session.
 */
export async function adminPost(
  req: NextRequest,
): Promise<{ admin: AdminSession; body: unknown; error?: never } | { error: NextResponse; admin?: never; body?: never }> {
  if (!features.admin) return { error: fail("Not found", 404) };
  const guard = await guardPost(req, "admin", 120, 60_000);
  if (guard.error) return { error: guard.error };
  const admin = await adminFromRequest(req);
  if (!admin) return { error: fail("Please sign in again.", 401) };
  return { admin, body: guard.body };
}
