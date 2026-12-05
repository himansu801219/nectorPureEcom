import "server-only";
import { env } from "../env";
import { db, isTestOrder, memoryOrders, type FulfilmentStatus, type OrderRecord, type PaymentStatus } from "../orders";
import { PACKS } from "../products";

// Everything the admin panel reads and changes about orders.
// Dates and "days" are Indian Standard Time, whatever time zone the server runs in.

const TZ = "Asia/Kolkata";
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
/** "2026-11-13" for a moment, in IST. */
export const istDay = (d: string | number | Date) => dayFmt.format(new Date(d));
const istMidnight = (day: string) => new Date(`${day}T00:00:00+05:30`);
const addDays = (day: string, n: number) => istDay(istMidnight(day).getTime() + n * 86_400_000 + 3_600_000);

export const MANUAL_PREFIX = "manual_";
export const isManualOrder = (o: Pick<OrderRecord, "razorpay_payment_id" | "channel">) =>
  o.channel === "whatsapp" || Boolean(o.razorpay_payment_id?.startsWith(MANUAL_PREFIX));
/** Test orders from the local test payment screen never count as sales on the live site. */
const counts = (o: OrderRecord) => !(env.isProd && isTestOrder(o));

/* ---------------------------------------------------------------- reading */

/** All orders created in [from, to), newest first. Fetched in pages, because the database returns at most 1000 rows at a time. */
export async function fetchOrders(from?: Date | null, to?: Date | null, max = 20_000): Promise<OrderRecord[]> {
  const sb = db();
  if (!sb) {
    return [...memoryOrders().values()]
      .filter((o) => (!from || o.created_at >= from.toISOString()) && (!to || o.created_at < to.toISOString()))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const out: OrderRecord[] = [];
  for (let offset = 0; offset < max; offset += 1000) {
    let q = sb.from("orders").select("*").order("created_at", { ascending: false }).range(offset, offset + 999);
    if (from) q = q.gte("created_at", from.toISOString());
    if (to) q = q.lt("created_at", to.toISOString());
    const { data, error } = await q;
    if (error) throw new Error(`fetchOrders failed: ${error.message}`);
    out.push(...(data as OrderRecord[]));
    if (data.length < 1000) break;
  }
  return out;
}

export type OrderFilters = {
  q?: string;
  pay?: PaymentStatus | "all";
  ship?: FulfilmentStatus | "toship" | "all";
  from?: string; // YYYY-MM-DD (IST)
  to?: string; // YYYY-MM-DD (IST), inclusive
  page?: number;
};
export const PAGE_SIZE = 25;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const PAY = ["all", "pending", "paid", "failed", "refunded"] as const;
const SHIP = ["all", "toship", "new", "packed", "shipped", "delivered", "cancelled"] as const;

/** Reads the filters from a page's URL, ignoring anything unexpected. */
export function filtersFrom(sp: Record<string, string | string[] | undefined> | URLSearchParams): OrderFilters {
  const get = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
    return (Array.isArray(v) ? v[0] : v ?? "")?.toString() ?? "";
  };
  const pay = get("pay") as (typeof PAY)[number];
  const ship = get("ship") as (typeof SHIP)[number];
  return {
    q: get("q").slice(0, 80),
    pay: PAY.includes(pay) ? pay : "all",
    ship: SHIP.includes(ship) ? ship : "all",
    from: DAY_RE.test(get("from")) ? get("from") : undefined,
    to: DAY_RE.test(get("to")) ? get("to") : undefined,
    page: Math.min(10_000, Math.max(1, Number.parseInt(get("page"), 10) || 1)),
  };
}

function parseFilters(f: OrderFilters) {
  const q = (f.q ?? "").trim().slice(0, 80);
  const digits = q.replace(/\D/g, "");
  return {
    q,
    digits,
    isPhone: digits.length >= 4 && digits.length === q.replace(/[\s+-]/g, "").length,
    idQuery: /^NP-?[2-9A-HJ-NP-Z]{1,6}$/i.test(q) ? q.toUpperCase().replace(/^NP-?/, "NP-") : null,
    from: f.from && DAY_RE.test(f.from) ? istMidnight(f.from) : null,
    to: f.to && DAY_RE.test(f.to) ? istMidnight(addDays(f.to, 1)) : null,
  };
}

function matcher(f: OrderFilters) {
  const p = parseFilters(f);
  return (o: OrderRecord) => {
    if (f.pay && f.pay !== "all" && o.payment_status !== f.pay) return false;
    if (f.ship === "toship" && !(o.payment_status === "paid" && ["new", "packed"].includes(o.fulfilment_status))) return false;
    if (f.ship && !["all", "toship"].includes(f.ship) && o.fulfilment_status !== f.ship) return false;
    if (!p.q) return true;
    if (p.idQuery) return o.id.startsWith(p.idQuery);
    if (p.isPhone) return o.phone.includes(p.digits.slice(-10));
    const needle = p.q.toLowerCase();
    return o.customer_name.toLowerCase().includes(needle) || (o.email ?? "").toLowerCase().includes(needle) || (o.address?.city ?? "").toLowerCase().includes(needle);
  };
}

/** Every order matching the filters (for the CSV download). */
export async function exportOrders(f: OrderFilters): Promise<OrderRecord[]> {
  const p = parseFilters(f);
  return (await fetchOrders(p.from, p.to)).filter(matcher(f));
}

/** One page of orders matching the filters, plus the total number that match. */
export async function listOrders(f: OrderFilters): Promise<{ rows: OrderRecord[]; total: number }> {
  const page = Math.max(1, Math.floor(f.page ?? 1));
  const { q, digits, isPhone, idQuery, from, to } = parseFilters(f);

  const sb = db();
  if (!sb) {
    const rows = (await fetchOrders(from, to)).filter(matcher(f));
    return { rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: rows.length };
  }

  let query = sb.from("orders").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (from) query = query.gte("created_at", from.toISOString());
  if (to) query = query.lt("created_at", to.toISOString());
  if (f.pay && f.pay !== "all") query = query.eq("payment_status", f.pay);
  if (f.ship === "toship") query = query.eq("payment_status", "paid").in("fulfilment_status", ["new", "packed"]);
  else if (f.ship && f.ship !== "all") query = query.eq("fulfilment_status", f.ship);
  if (q) {
    // Escape the characters that have meaning in a LIKE pattern.
    const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    if (idQuery) query = query.like("id", `${idQuery}%`);
    else if (isPhone) query = query.like("phone", `%${digits.slice(-10)}%`);
    else query = query.or(`customer_name.ilike.${JSON.stringify(like)},email.ilike.${JSON.stringify(like)},address->>city.ilike.${JSON.stringify(like)}`);
  }
  const { data, count, error } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(`listOrders failed: ${error.message}`);
  return { rows: data as OrderRecord[], total: count ?? 0 };
}

/** Other orders from the same phone number (for the order page). */
export async function ordersForPhone(phone: string, exceptId: string): Promise<OrderRecord[]> {
  const sb = db();
  if (!sb) return [...memoryOrders().values()].filter((o) => o.phone === phone && o.id !== exceptId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data, error } = await sb.from("orders").select("*").eq("phone", phone).neq("id", exceptId).order("created_at", { ascending: false }).limit(20);
  if (error) throw new Error(`ordersForPhone failed: ${error.message}`);
  return data as OrderRecord[];
}

export async function countAccounts(): Promise<number | null> {
  const sb = db();
  if (!sb) return null;
  const { count, error } = await sb.from("customers").select("id", { count: "exact", head: true });
  if (error) return null;
  return count ?? 0;
}

/* -------------------------------------------------------------- dashboard */

export type RangeKey = "today" | "7d" | "30d" | "90d" | "365d" | "all";
export const RANGES: { key: RangeKey; label: string; days: number | null }[] = [
  { key: "today", label: "Today", days: 1 },
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "90d", label: "90 days", days: 90 },
  { key: "365d", label: "12 months", days: 365 },
  { key: "all", label: "All time", days: null },
];

type Tally = { revenue: number; orders: number };
export type DashboardStats = {
  range: RangeKey;
  fromDay: string | null;
  toDay: string;
  revenue: number;
  paidOrders: number;
  avgOrder: number;
  pouches: number;
  previous: Tally | null;
  refunded: Tally;
  unpaid: { pending: number; failed: number; value: number };
  checkoutSuccess: number | null; // % of started checkouts that were paid
  pipeline: Record<FulfilmentStatus, number>;
  toShip: number;
  buyers: number;
  repeatBuyers: number;
  series: { key: string; label: string; revenue: number; orders: number }[];
  packMix: { name: string; qty: number; revenue: number }[];
  states: { name: string; orders: number; revenue: number }[];
  cities: { name: string; orders: number; revenue: number }[];
  manualShare: Tally;
  recent: OrderRecord[];
  followUp: OrderRecord[];
  testData: boolean;
};

const sumUp = (list: OrderRecord[]): Tally => ({ revenue: list.reduce((s, o) => s + o.total, 0), orders: list.length });
const top = (m: Map<string, Tally>, n: number) =>
  [...m.entries()].map(([name, t]) => ({ name, ...t })).sort((a, b) => b.revenue - a.revenue || b.orders - a.orders).slice(0, n);

export async function dashboardStats(range: RangeKey): Promise<DashboardStats> {
  const def = RANGES.find((r) => r.key === range) ?? RANGES[2];
  const today = istDay(Date.now());
  const fromDay = def.days ? addDays(today, -(def.days - 1)) : null;
  const all = (await fetchOrders()).filter(counts);
  const inRange = (o: OrderRecord) => !fromDay || istDay(o.created_at) >= fromDay;
  const period = all.filter(inRange);
  const paid = period.filter((o) => o.payment_status === "paid");

  let previous: Tally | null = null;
  if (fromDay && def.days) {
    const prevFrom = addDays(fromDay, -def.days);
    previous = sumUp(all.filter((o) => o.payment_status === "paid" && istDay(o.created_at) >= prevFrom && istDay(o.created_at) < fromDay));
  }

  // Checkout success: of the checkouts started in this period (older than 30 minutes, so
  // people still paying aren't counted as lost), how many were paid.
  const settled = period.filter((o) => Date.now() - Date.parse(o.created_at) > 30 * 60_000 && !isManualOrder(o));
  const settledPaid = settled.filter((o) => o.payment_status === "paid" || o.payment_status === "refunded").length;
  const pending = period.filter((o) => o.payment_status === "pending");
  const failed = period.filter((o) => o.payment_status === "failed");

  const pipeline: Record<FulfilmentStatus, number> = { new: 0, packed: 0, shipped: 0, delivered: 0, cancelled: 0 };
  paid.forEach((o) => (pipeline[o.fulfilment_status] += 1));
  // "To ship" is about the whole shop, not just this period.
  const toShip = all.filter((o) => o.payment_status === "paid" && (o.fulfilment_status === "new" || o.fulfilment_status === "packed")).length;

  // Buyers: unique phone numbers. Repeat buyer: has more than one paid order, ever.
  const paidAllTime = new Map<string, number>();
  all.filter((o) => o.payment_status === "paid").forEach((o) => paidAllTime.set(o.phone, (paidAllTime.get(o.phone) ?? 0) + 1));
  const buyers = new Set(paid.map((o) => o.phone));
  const repeatBuyers = [...buyers].filter((p) => (paidAllTime.get(p) ?? 0) > 1).length;

  // Revenue over time: one bar per day (up to 90 days), otherwise per month.
  const byMonth = !def.days || def.days > 90;
  const series: DashboardStats["series"] = [];
  const bucket = (o: OrderRecord) => (byMonth ? istDay(o.created_at).slice(0, 7) : istDay(o.created_at));
  const sums = new Map<string, Tally>();
  paid.forEach((o) => {
    const k = bucket(o);
    const t = sums.get(k) ?? { revenue: 0, orders: 0 };
    t.revenue += o.total;
    t.orders += 1;
    sums.set(k, t);
  });
  if (byMonth) {
    const firstDay = fromDay ?? (all.length ? istDay(all[all.length - 1].created_at) : today);
    for (let m = firstDay.slice(0, 7); m <= today.slice(0, 7); ) {
      const t = sums.get(m) ?? { revenue: 0, orders: 0 };
      series.push({ key: m, label: new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: TZ }), ...t });
      const [y, mo] = m.split("-").map(Number);
      m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
    }
  } else {
    for (let d = fromDay!; d <= today; d = addDays(d, 1)) {
      const t = sums.get(d) ?? { revenue: 0, orders: 0 };
      series.push({ key: d, label: istMidnight(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TZ }), ...t });
    }
  }

  const packs = new Map<string, Tally>();
  PACKS.forEach((p) => packs.set(p.netWeight, { revenue: 0, orders: 0 }));
  const states = new Map<string, Tally>();
  const cities = new Map<string, Tally>();
  for (const o of paid) {
    for (const l of o.items ?? []) {
      const t = packs.get(l.netWeight) ?? { revenue: 0, orders: 0 };
      t.orders += l.qty;
      t.revenue += l.lineTotal;
      packs.set(l.netWeight, t);
    }
    const add = (m: Map<string, Tally>, k: string) => {
      const t = m.get(k) ?? { revenue: 0, orders: 0 };
      t.orders += 1;
      t.revenue += o.total;
      m.set(k, t);
    };
    add(states, o.address?.state || "Unknown");
    add(cities, `${o.address?.city || "Unknown"}, ${o.address?.state || ""}`.replace(/, $/, ""));
  }

  // Unpaid checkouts from the last 7 days whose customer hasn't paid since: worth a WhatsApp follow-up.
  const weekAgo = addDays(today, -6);
  const paidSince = new Map<string, string>();
  all.filter((o) => o.payment_status === "paid").forEach((o) => {
    if ((paidSince.get(o.phone) ?? "") < o.created_at) paidSince.set(o.phone, o.created_at);
  });
  const seen = new Set<string>();
  const followUp = all
    .filter((o) => (o.payment_status === "pending" || o.payment_status === "failed") && istDay(o.created_at) >= weekAgo)
    .filter((o) => Date.now() - Date.parse(o.created_at) > 30 * 60_000)
    .filter((o) => (paidSince.get(o.phone) ?? "") < o.created_at)
    .filter((o) => (seen.has(o.phone) ? false : (seen.add(o.phone), true)))
    .slice(0, 10);

  const rev = sumUp(paid);
  return {
    range: def.key,
    fromDay,
    toDay: today,
    revenue: rev.revenue,
    paidOrders: rev.orders,
    avgOrder: rev.orders ? Math.round(rev.revenue / rev.orders) : 0,
    pouches: paid.reduce((s, o) => s + o.pouches, 0),
    previous,
    refunded: sumUp(period.filter((o) => o.payment_status === "refunded")),
    unpaid: { pending: pending.length, failed: failed.length, value: [...pending, ...failed].reduce((s, o) => s + o.total, 0) },
    checkoutSuccess: settled.length ? Math.round((settledPaid / settled.length) * 100) : null,
    pipeline,
    toShip,
    buyers: buyers.size,
    repeatBuyers,
    series,
    packMix: [...packs.entries()].map(([name, t]) => ({ name, qty: t.orders, revenue: t.revenue })),
    states: top(states, 8),
    cities: top(cities, 8),
    manualShare: sumUp(paid.filter(isManualOrder)),
    recent: all.slice(0, 8),
    followUp,
    testData: !env.isProd,
  };
}

/* -------------------------------------------------------------- customers */

export type CustomerRow = { phone: string; name: string; email: string | null; city: string; state: string; orders: number; spent: number; first: string; last: string };

/** Everyone who has paid for an order, grouped by mobile number. */
export async function customerList(q = "", sort: "spent" | "recent" | "orders" = "recent"): Promise<{ rows: CustomerRow[]; all: CustomerRow[] }> {
  // Paid orders only: someone whose only order was refunded is not counted as a customer.
  const orders = (await fetchOrders()).filter(counts).filter((o) => o.payment_status === "paid");
  const map = new Map<string, CustomerRow>();
  // Oldest first, so the newest order's name and address win.
  for (const o of [...orders].reverse()) {
    const c = map.get(o.phone) ?? { phone: o.phone, name: o.customer_name, email: o.email, city: "", state: "", orders: 0, spent: 0, first: o.created_at, last: o.created_at };
    c.name = o.customer_name;
    c.email = o.email ?? c.email;
    c.city = o.address?.city ?? "";
    c.state = o.address?.state ?? "";
    c.last = o.created_at;
    c.orders += 1;
    c.spent += o.total;
    map.set(o.phone, c);
  }
  const needle = q.trim().toLowerCase();
  const rows = [...map.values()].filter(
    (c) => !needle || c.name.toLowerCase().includes(needle) || c.phone.includes(needle.replace(/\D/g, "") || "~") || (c.email ?? "").toLowerCase().includes(needle) || c.city.toLowerCase().includes(needle),
  );
  const by = { spent: (a: CustomerRow, b: CustomerRow) => b.spent - a.spent, orders: (a: CustomerRow, b: CustomerRow) => b.orders - a.orders || b.spent - a.spent, recent: (a: CustomerRow, b: CustomerRow) => b.last.localeCompare(a.last) };
  return { rows: rows.sort(by[sort]), all: [...map.values()] };
}

/* --------------------------------------------------------------- changes */

type Changes = Partial<Pick<OrderRecord, "fulfilment_status" | "tracking_url" | "awb" | "courier" | "admin_note" | "payment_status" | "razorpay_payment_id" | "channel">>;

/**
 * Updates an order only if it is still in one of the expected states, so two people
 * clicking at once (or a webhook arriving meanwhile) can't undo each other.
 * Returns false if the order wasn't in that state.
 */
export async function updateOrder(id: string, changes: Changes, when: { pay?: PaymentStatus[] } = {}): Promise<boolean> {
  const sb = db();
  if (!sb) {
    const o = memoryOrders().get(id);
    if (!o || (when.pay && !when.pay.includes(o.payment_status))) return false;
    Object.assign(o, changes, { updated_at: new Date().toISOString() });
    return true;
  }
  let q = sb.from("orders").update(changes).eq("id", id);
  if (when.pay) q = q.in("payment_status", when.pay);
  const { data, error } = await q.select("id");
  if (error) throw new Error(`updateOrder failed: ${error.message}`);
  return (data?.length ?? 0) === 1;
}
