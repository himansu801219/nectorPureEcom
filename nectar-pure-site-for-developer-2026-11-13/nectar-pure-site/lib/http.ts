import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { rateLimit } from "./rate-limit";
import { checkCloudflareSecurity, hasHoneypotValue, isBotTrapped, trapBot } from "./bot-trap";

export const json = (data: unknown, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

export const fail = (message: string, status = 400, extra?: Record<string, unknown>) =>
  json({ ok: false, error: message, ...extra }, status);

export function clientIp(req: NextRequest): string {
  // On Cloudflare this header is set by Cloudflare itself and can't be faked by the visitor.
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Rejects cross-site browser requests. Browsers always send Origin on POST;
 * a mismatch means another site is trying to drive our API.
 */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser client: no ambient credentials to abuse
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Reads a JSON body with a hard size cap. Returns null on any problem. */
export async function readJson(req: NextRequest, maxBytes = 16_000): Promise<unknown | null> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return null;
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Routes where a burst usually means abuse (they send email or delete data). */
const STRICT_BUCKETS = new Set(["contact", "account-code", "account-delete", "admin-code", "admin-verify"]);

type RateLimitBinding = { limit(opts: { key: string }): Promise<{ success: boolean }> };

/**
 * Cloudflare's global rate limiter (bindings RL_API / RL_STRICT in wrangler.jsonc).
 * Unlike the in-memory limiter it is shared by every server, so a distributed
 * attacker can't get around it. Outside Cloudflare (local development) it allows all.
 */
export async function edgeRateLimit(key: string, strict = false): Promise<boolean> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env = (await getCloudflareContext({ async: true })).env as unknown as Record<string, RateLimitBinding | undefined>;
    const binding = env[strict ? "RL_STRICT" : "RL_API"];
    if (!binding) return true;
    return (await binding.limit({ key })).success;
  } catch {
    return true;
  }
}

const tooMany = (retryAfter: number) => {
  const res = fail("Too many requests. Please wait a moment and try again.", 429);
  res.headers.set("Retry-After", String(retryAfter));
  return res;
};

/**
 * Common guard for public POST endpoints: same-origin, rate limit, JSON body.
 * Returns either the parsed body or a ready-made error response.
 */
export async function guardPost(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<{ body: unknown; error?: never } | { body?: never; error: NextResponse }> {
  if (!isSameOrigin(req)) return { error: fail("Forbidden", 403) };
  const ip = clientIp(req);

  // 1. Bot Trap check: if this IP has previously triggered the trap link or honeypot
  if (isBotTrapped(ip)) {
    return { error: fail("Access denied. Please try again later.", 403) };
  }

  // 2. Cloudflare threat score & bot intelligence check
  const sec = checkCloudflareSecurity(req);
  if (sec.blocked) {
    trapBot(ip, sec.reason ?? "Cloudflare threat intelligence", req.headers.get("user-agent") ?? "");
    return { error: fail("Request blocked by security policy.", 403) };
  }

  // 3. In-memory and Cloudflare Edge Rate Limiting
  const rl = rateLimit(`${bucket}:${ip}`, limit, windowMs);
  if (!rl.ok) return { error: tooMany(rl.retryAfter) };
  if (!(await edgeRateLimit(`${bucket}:${ip}`, STRICT_BUCKETS.has(bucket)))) return { error: tooMany(60) };

  // 4. Body parsing
  const body = await readJson(req);
  if (body === null) return { error: fail("Invalid request", 400) };

  // 5. Form honeypot check: if a bot filled hidden trap fields, trap it and return fake success
  if (hasHoneypotValue(body)) {
    trapBot(ip, `Filled honeypot field in ${bucket}`, req.headers.get("user-agent") ?? "");
    return { error: json({ ok: true }) };
  }

  return { body };
}
