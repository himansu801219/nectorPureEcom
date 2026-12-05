import "server-only";
import type { NextRequest } from "next/server";
import { env } from "./env";

export type BotTrapEntry = {
  ip: string;
  reason: string;
  userAgent: string;
  trappedAt: number;
  count: number;
};

// Trapped bots are banned from API routes for 24 hours.
const BAN_DURATION_MS = 24 * 60 * 60 * 1000;

const trappedBots: Map<string, BotTrapEntry> =
  ((globalThis as Record<string, unknown>).__npTrappedBots as Map<string, BotTrapEntry>) ?? new Map();
(globalThis as Record<string, unknown>).__npTrappedBots = trappedBots;

let lastCleanup = 0;

function cleanupExpired() {
  const now = Date.now();
  if (now - lastCleanup > 5 * 60 * 1000) {
    for (const [ip, entry] of trappedBots) {
      if (now - entry.trappedAt > BAN_DURATION_MS) {
        trappedBots.delete(ip);
      }
    }
    lastCleanup = now;
  }
}

function isLocalIp(ip: string): boolean {
  return (
    !ip ||
    ip === "unknown" ||
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip.startsWith("172.16.")
  );
}

/** Check if this visitor IP is currently banned by the bot trap */
export function isBotTrapped(ip: string): boolean {
  if (isLocalIp(ip)) return false;
  cleanupExpired();
  const entry = trappedBots.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.trappedAt > BAN_DURATION_MS) {
    trappedBots.delete(ip);
    return false;
  }
  entry.count += 1;
  return true;
}

/** Trap a suspicious bot or scraper, logging the incident and banning the IP */
export function trapBot(ip: string, reason: string, userAgent = "unknown"): void {
  if (isLocalIp(ip)) return;
  const existing = trappedBots.get(ip);
  const now = Date.now();
  if (existing) {
    existing.count += 1;
    existing.trappedAt = now;
    existing.reason = reason;
  } else {
    trappedBots.set(ip, {
      ip,
      reason,
      userAgent: userAgent.slice(0, 200),
      trappedAt: now,
      count: 1,
    });
  }
  console.warn(`[bot-trap] Trapped bot IP: ${ip} | Reason: ${reason} | UA: ${userAgent.slice(0, 100)}`);
}

/**
 * Checks Cloudflare threat score & bot intelligence headers.
 * Cloudflare injects these headers on proxied traffic at the edge.
 */
export function checkCloudflareSecurity(req: NextRequest): { blocked: boolean; reason?: string } {
  // 1. Cloudflare Threat Score (0 clean to 100 high threat).
  const threatScoreHeader = req.headers.get("cf-threat-score");
  if (threatScoreHeader) {
    const score = Number.parseInt(threatScoreHeader, 10);
    if (!Number.isNaN(score) && score >= 50) {
      return { blocked: true, reason: `Cloudflare threat score too high (${score}/100)` };
    }
  }

  // 2. Cloudflare Bot Management Score (1 automated malicious to 99 verified human).
  const cfBotScore = req.headers.get("cf-bot-score");
  const isVerifiedBot = req.headers.get("cf-verified-bot") === "true";
  if (cfBotScore && !isVerifiedBot) {
    const score = Number.parseInt(cfBotScore, 10);
    if (!Number.isNaN(score) && score < 15) {
      return { blocked: true, reason: `Cloudflare bot score too low (${score}/99)` };
    }
  }

  // 3. Known automated attack scanners attempting to POST to API endpoints directly
  if (env.isProd) {
    const ua = (req.headers.get("user-agent") ?? "").toLowerCase();
    const knownScrapers = [
      "sqlmap",
      "nikto",
      "masscan",
      "zgrab",
      "scrapy",
      "aiohttp",
      "python-requests",
      "python-urllib",
      "httpclient",
      "libwww-perl",
    ];
    if (knownScrapers.some((tool) => ua.includes(tool))) {
      return { blocked: true, reason: `Automated scanner/scraper User-Agent (${ua.slice(0, 50)})` };
    }
  }

  return { blocked: false };
}

/** Check if any honeypot input field has been populated by a bot */
export function hasHoneypotValue(
  body: unknown,
  fields: string[] = ["website", "company", "hp_url", "address_secondary", "hp_confirm"],
): boolean {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  for (const f of fields) {
    const val = b[f];
    if (typeof val === "string" && val.trim().length > 0) {
      return true;
    }
  }
  return false;
}
