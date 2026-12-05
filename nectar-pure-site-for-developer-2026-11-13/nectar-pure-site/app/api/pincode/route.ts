import type { NextRequest } from "next/server";
import { json, fail, clientIp, edgeRateLimit } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { normaliseState, pincodeSchema } from "@/lib/validation";

export const runtime = "nodejs";

type PostOffice = { District?: string; State?: string };
type IndiaPostResponse = { Status?: string; PostOffice?: PostOffice[] | null }[];

// Server-side proxy for the free India Post pincode API: keeps the browser's
// CSP tight, validates input and caches results.
export async function GET(req: NextRequest) {
  const pin = pincodeSchema.safeParse(req.nextUrl.searchParams.get("pin") ?? "");
  if (!pin.success) return fail("Invalid pincode", 400);
  const ip = clientIp(req);
  if (!rateLimit(`pin:${ip}`, 30, 60_000).ok || !(await edgeRateLimit(`pin:${ip}`))) return fail("Too many requests", 429);

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin.data}`, {
      signal: AbortSignal.timeout(5_000),
      next: { revalidate: 60 * 60 * 24 * 7 },
    });
    if (!res.ok) return fail("Lookup failed", 502);
    const data = (await res.json()) as IndiaPostResponse;
    const po = data?.[0]?.Status === "Success" ? data[0].PostOffice?.[0] : undefined;
    if (!po?.District || !po.State) return fail("Pincode not found", 404);
    return json({ ok: true, city: po.District.slice(0, 60), state: normaliseState(po.State) });
  } catch {
    return fail("Lookup failed", 502);
  }
}
