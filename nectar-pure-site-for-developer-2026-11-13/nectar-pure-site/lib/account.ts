import "server-only";
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "./env";
import { db, unlinkCustomerOrders } from "./orders";
import type { CustomerInput, ProfileInput } from "./validation";

// Customer accounts: sign in with a one-time code sent to your email. There are no passwords
// to leak, and signing up and signing in are the same step, so nobody can use this to find
// out whether an email has an account. Codes and session tokens are only ever stored hashed.

export type SavedAddress = Pick<CustomerInput, "house" | "area" | "landmark" | "city" | "state" | "pincode">;
export type Customer = { id: string; email: string; name: string | null; phone: string | null; address: SavedAddress | null };

type CodeRow = { email_hash: string; code_hash: string; salt: string; expires_at: string; attempts: number; last_sent_at: string; sent_count: number; window_start: string };
type SessionRow = { token_hash: string; customer_id: string; expires_at: string };

const CODE_TTL = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const RESEND_AFTER = env.isProd ? 60_000 : 2_000;
const SENDS_PER_HOUR = env.isProd ? 5 : 100;
const SESSION_TTL = 30 * 24 * 60 * 60_000;

// The __Host- prefix makes browsers refuse the cookie unless it is Secure and for this exact site.
const COOKIE = env.isProd ? "__Host-np_session" : "np_session";

/* ---------- In-memory store for local development only ---------- */
type Memory = { customers: Map<string, Customer>; codes: Map<string, CodeRow>; sessions: Map<string, SessionRow> };
const memory: Memory = ((globalThis as Record<string, unknown>).__npAccounts as Memory) ?? { customers: new Map(), codes: new Map(), sessions: new Map() };
(globalThis as Record<string, unknown>).__npAccounts = memory;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const iso = (ms: number) => new Date(ms).toISOString();

function must<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(`Account store: ${error.message}`);
  return data;
}

/** Makes a new code for this email, or says it has had too many recently. */
export async function createLoginCode(email: string): Promise<{ code: string; limited?: never } | { limited: true; code?: never }> {
  const email_hash = sha256(email);
  const now = Date.now();
  const sb = db();
  const row: CodeRow | null | undefined = sb
    ? must(await sb.from("login_codes").select("*").eq("email_hash", email_hash).maybeSingle())
    : memory.codes.get(email_hash);

  const sameWindow = row && now - Date.parse(row.window_start) < 60 * 60_000;
  if (row && now - Date.parse(row.last_sent_at) < RESEND_AFTER) return { limited: true };
  if (row && sameWindow && row.sent_count >= SENDS_PER_HOUR) return { limited: true };

  const code = String(randomInt(100_000, 1_000_000));
  const salt = randomBytes(16).toString("hex");
  const next: CodeRow = {
    email_hash,
    code_hash: sha256(`${salt}:${code}`),
    salt,
    expires_at: iso(now + CODE_TTL),
    attempts: 0,
    last_sent_at: iso(now),
    sent_count: sameWindow ? row.sent_count + 1 : 1,
    window_start: sameWindow ? row.window_start : iso(now),
  };
  if (sb) {
    must(await sb.from("login_codes").upsert(next).select("email_hash"));
    // Abandoned codes shouldn't pile up.
    must(await sb.from("login_codes").delete().lt("expires_at", iso(now - 24 * 60 * 60_000)).select("email_hash"));
  } else {
    memory.codes.set(email_hash, next);
  }
  return { code };
}

/** True only once, for the right code, within its time and attempt limits. */
export async function verifyLoginCode(email: string, code: string): Promise<boolean> {
  const email_hash = sha256(email);
  const sb = db();
  const row: CodeRow | null | undefined = sb
    ? must(await sb.from("login_codes").select("*").eq("email_hash", email_hash).maybeSingle())
    : memory.codes.get(email_hash);
  if (!row || Date.now() > Date.parse(row.expires_at) || row.attempts >= MAX_ATTEMPTS) return false;

  // Count the attempt before checking it. Conditional, so parallel guesses can't share one attempt.
  if (sb) {
    const counted = must(await sb.from("login_codes").update({ attempts: row.attempts + 1 }).eq("email_hash", email_hash).eq("attempts", row.attempts).select("email_hash"));
    if (!counted?.length) return false;
  } else {
    row.attempts += 1;
  }

  const expected = Buffer.from(row.code_hash), given = Buffer.from(sha256(`${row.salt}:${code}`));
  if (!timingSafeEqual(expected, given)) return false;

  // One use only: whoever actually deletes the code is the one who signs in.
  if (sb) {
    const used = must(await sb.from("login_codes").delete().eq("email_hash", email_hash).eq("code_hash", row.code_hash).select("email_hash"));
    return used?.length === 1;
  }
  return memory.codes.delete(email_hash);
}

export async function findOrCreateCustomer(email: string): Promise<Customer> {
  const sb = db();
  if (!sb) {
    const found = [...memory.customers.values()].find((c) => c.email === email);
    if (found) return found;
    const created: Customer = { id: randomUUID(), email, name: null, phone: null, address: null };
    memory.customers.set(created.id, created);
    return created;
  }
  const found = must(await sb.from("customers").select("*").eq("email", email).maybeSingle()) as Customer | null;
  if (found) return found;
  const { data, error } = await sb.from("customers").insert({ email }).select().single();
  if (!error) return data as Customer;
  // Two sign-ins at the same moment: the other one created it.
  if (error.code === "23505") return must(await sb.from("customers").select("*").eq("email", email).single()) as Customer;
  throw new Error(`Account store: ${error.message}`);
}

/** Starts a session and returns the token for the cookie. Only its hash is stored. */
export async function createSession(customerId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const row: SessionRow = { token_hash: sha256(token), customer_id: customerId, expires_at: iso(Date.now() + SESSION_TTL) };
  const sb = db();
  if (sb) {
    must(await sb.from("customer_sessions").insert(row).select("token_hash"));
    must(await sb.from("customer_sessions").delete().eq("customer_id", customerId).lt("expires_at", iso(Date.now())).select("token_hash"));
  } else {
    memory.sessions.set(row.token_hash, row);
  }
  return token;
}

const tokenFrom = (req: NextRequest) => {
  const token = req.cookies.get(COOKIE)?.value;
  return token && /^[\w-]{43}$/.test(token) ? token : null;
};

/** Finds a signed-in customer by token hash. */
export async function customerFromToken(token: string | null | undefined): Promise<Customer | null> {
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const token_hash = sha256(token);
  const sb = db();
  if (!sb) {
    const s = memory.sessions.get(token_hash);
    if (!s) return null;
    if (Date.now() > Date.parse(s.expires_at)) {
      memory.sessions.delete(token_hash);
      return null;
    }
    return memory.customers.get(s.customer_id) ?? null;
  }
  const s = must(await sb.from("customer_sessions").select("*").eq("token_hash", token_hash).maybeSingle()) as SessionRow | null;
  if (!s) return null;
  if (Date.now() > Date.parse(s.expires_at)) {
    must(await sb.from("customer_sessions").delete().eq("token_hash", token_hash).select("token_hash"));
    return null;
  }
  return must(await sb.from("customers").select("*").eq("id", s.customer_id).maybeSingle()) as Customer | null;
}

/** The signed-in customer, worked out from server cookies() alone. */
export async function currentCustomer(): Promise<Customer | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE)?.value;
    return customerFromToken(token);
  } catch {
    return null;
  }
}

/** The signed-in customer, worked out from the request cookie alone. Never from anything the browser claims. */
export async function customerFromRequest(req: NextRequest): Promise<Customer | null> {
  return customerFromToken(tokenFrom(req));
}

export async function endSession(req: NextRequest): Promise<void> {
  const token = tokenFrom(req);
  if (!token) return;
  const token_hash = sha256(token);
  const sb = db();
  if (sb) must(await sb.from("customer_sessions").delete().eq("token_hash", token_hash).select("token_hash"));
  else memory.sessions.delete(token_hash);
}

export async function saveProfile(customerId: string, p: ProfileInput): Promise<void> {
  const address: SavedAddress = { house: p.house, area: p.area, landmark: p.landmark, city: p.city, state: p.state, pincode: p.pincode };
  const sb = db();
  if (sb) {
    must(await sb.from("customers").update({ name: p.name, phone: p.phone, address }).eq("id", customerId).select("id"));
    return;
  }
  const c = memory.customers.get(customerId);
  if (c) Object.assign(c, { name: p.name, phone: p.phone, address });
}

/** Erases the profile and every session. Past orders stay for tax records, no longer linked to it. */
export async function deleteCustomer(customerId: string): Promise<void> {
  await unlinkCustomerOrders(customerId);
  const sb = db();
  if (sb) {
    must(await sb.from("customer_sessions").delete().eq("customer_id", customerId).select("token_hash"));
    must(await sb.from("customers").delete().eq("id", customerId).select("id"));
    return;
  }
  for (const [k, s] of memory.sessions) if (s.customer_id === customerId) memory.sessions.delete(k);
  memory.customers.delete(customerId);
}

/**
 * Ties a new order to whoever is signed in and remembers their details for next time.
 * An account problem must never stop someone from buying, so it falls back to a guest order.
 */
export async function accountForOrder(req: NextRequest, customer: CustomerInput): Promise<{ customer: CustomerInput; customerId: string | null }> {
  try {
    const account = await customerFromRequest(req);
    if (!account) return { customer, customerId: null };
    await saveProfile(account.id, customer);
    return { customer: { ...customer, email: customer.email || account.email }, customerId: account.id };
  } catch (err) {
    console.error("[account] order continues as guest:", (err as Error).message);
    return { customer, customerId: null };
  }
}

/** What the browser may see. The internal ID stays on the server. */
export const publicCustomer = (c: Customer) => ({ email: c.email, name: c.name, phone: c.phone, address: c.address });

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set({ name: COOKIE, value: token, httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", maxAge: SESSION_TTL / 1000 });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({ name: COOKIE, value: "", httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", maxAge: 0 });
}
