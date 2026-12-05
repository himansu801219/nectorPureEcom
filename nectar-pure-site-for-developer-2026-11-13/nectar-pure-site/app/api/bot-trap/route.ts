import type { NextRequest } from "next/server";
import { clientIp, fail } from "@/lib/http";
import { trapBot } from "@/lib/bot-trap";

export const runtime = "nodejs";

/**
 * Invisible Honeypot & Bot Trap endpoint.
 *
 * This URL (/api/bot-trap) is blocked in robots.txt and linked through a hidden
 * off-screen element in the site footer.
 *
 * Legitimate search crawlers (Google, Bing) follow robots.txt and will never crawl it.
 * Real visitors will never see or trigger it.
 *
 * Rogue bots, scrapers, and automated crawlers that follow all links indiscriminately
 * will step directly into this trap. Their IP is banned from accessing all /api/ routes
 * for 24 hours.
 */
function handleBotTrap(req: NextRequest) {
  const ip = clientIp(req);
  const ua = req.headers.get("user-agent") ?? "unknown";

  trapBot(ip, "Accessed hidden /api/bot-trap crawler honeypot", ua);

  const res = fail("Access denied.", 403, { error: "Security check triggered" });
  res.headers.set("Retry-After", "86400");
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store, private");
  return res;
}

export async function GET(req: NextRequest) {
  return handleBotTrap(req);
}

export async function POST(req: NextRequest) {
  return handleBotTrap(req);
}

export async function HEAD(req: NextRequest) {
  return handleBotTrap(req);
}
