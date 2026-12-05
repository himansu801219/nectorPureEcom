import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest, NextResponse } from "next/server";
import { env, features } from "../env";
import { db } from "../orders";

// Admin sign-in. Same one-time email code as customer accounts, but:
//  - only emails listed in ADMIN_EMAILS can get in (checked again on EVERY request,
//    so removing someone from ADMIN_EMAILS locks them out at once),
//  - its own session, cookie and table, valid 12 hours,
//  - SameSite=Strict, so other websites can never send admin requests with it.

export type AdminSession = { email: string; expiresAt: string };
type Row = { token_hash: string; email: string; expires_at: string; created_at?: string; ip?: string | null; user_agent?: string | null };

const SESSION_TTL = 12 * 60 * 60_000;
export const ADMIN_COOKIE = env.isProd ? "__Host-np_admin" : "np_admin";

const memory: Map<string, Row> = ((globalThis as Record<string, unknown>).__npAdminSessions as Map<string, Row>) ?? new Map();
(globalThis as Record<string, unknown>).__npAdminSessions = memory;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** On your own computer with no ADMIN_EMAILS set, any email may sign in (test mode). Never on the live site. */
export const openTestMode = () => !env.isProd && env.adminEmails.length === 0;

export const isAdminEmail = (email: string) => {
  const e = email.trim().toLowerCase();
  return openTestMode() || env.adminEmails.includes(e);
};

export async function createAdminSession(email: string, ip: string, userAgent: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const row: Row = {
    token_hash: sha256(token),
    email: email.toLowerCase(),
    expires_at: new Date(Date.now() + SESSION_TTL).toISOString(),
    ip: ip.slice(0, 64),
    user_agent: userAgent.slice(0, 300),
  };
  const sb = db();
  if (!sb) {
    memory.set(row.token_hash, row);
    return token;
  }
  const { error } = await sb.from("admin_sessions").insert(row);
  if (error) throw new Error(`Admin session: ${error.message}`);
  // Tidy up expired sessions.
  await sb.from("admin_sessions").delete().lt("expires_at", new Date().toISOString());
  return token;
}

async function sessionFromToken(token: string | undefined): Promise<AdminSession | null> {
  if (!features.admin || !token || !/^[\w-]{43}$/.test(token)) return null;
  const hash = sha256(token);
  const sb = db();
  let row: Row | null = null;
  if (!sb) row = memory.get(hash) ?? null;
  else {
    const { data, error } = await sb.from("admin_sessions").select("*").eq("token_hash", hash).maybeSingle();
    if (error) throw new Error(`Admin session: ${error.message}`);
    row = (data as Row) ?? null;
  }
  if (!row || Date.now() > Date.parse(row.expires_at)) return null;
  // Removed from ADMIN_EMAILS? Then this session is worthless, whatever its expiry.
  if (!isAdminEmail(row.email)) return null;
  return { email: row.email, expiresAt: row.expires_at };
}

/** For route handlers. */
export const adminFromRequest = (req: NextRequest) => sessionFromToken(req.cookies.get(ADMIN_COOKIE)?.value);

/** For admin pages: the signed-in admin, or a redirect to the sign-in page. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await sessionFromToken((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!session) redirect("/admin/login");
  return session;
}

/** For pages that work either way (the sign-in page). */
export async function currentAdmin(): Promise<AdminSession | null> {
  return sessionFromToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

export async function endAdminSession(req: NextRequest): Promise<void> {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return;
  const hash = sha256(token);
  const sb = db();
  if (!sb) memory.delete(hash);
  else await sb.from("admin_sessions").delete().eq("token_hash", hash);
}

/** Signs this admin out on every device (e.g. after losing a phone). */
export async function endAllAdminSessions(email: string): Promise<void> {
  const sb = db();
  if (!sb) {
    for (const [k, r] of memory) if (r.email === email) memory.delete(k);
    return;
  }
  const { error } = await sb.from("admin_sessions").delete().eq("email", email);
  if (error) throw new Error(`Admin session: ${error.message}`);
}

export function setAdminCookie(res: NextResponse, token: string) {
  res.cookies.set({ name: ADMIN_COOKIE, value: token, httpOnly: true, secure: env.isProd, sameSite: "strict", path: "/", maxAge: SESSION_TTL / 1000 });
}

export function clearAdminCookie(res: NextResponse) {
  res.cookies.set({ name: ADMIN_COOKIE, value: "", httpOnly: true, secure: env.isProd, sameSite: "strict", path: "/", maxAge: 0 });
}
