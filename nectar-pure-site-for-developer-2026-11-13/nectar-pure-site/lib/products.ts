// Single source of truth for everything that costs money.
// The server recalculates every order total from this file and never trusts a
// price sent by the browser. Prices are whole rupees (INR, GST inclusive).
//
// To change a price, edit PACKS below. Selling price must never be above MRP,
// and MRP must match what is printed on the pack.

export type PackId = "np-aio-250" | "np-aio-500" | "np-aio-1000";

export type Pack = {
  id: PackId;
  label: string; // pill text
  netWeight: string; // printed net weight
  grams: number;
  packs: number; // number of 250 g pouches in this option
  price: number; // selling price, ₹
  mrp: number; // maximum retail price, ₹
  sku: string;
  inStock: boolean;
};

export const PACKS: readonly Pack[] = [
  { id: "np-aio-250", label: "250 g", netWeight: "250 g", grams: 250, packs: 1, price: 149, mrp: 149, sku: "NP-AIO-250G", inStock: true },
  { id: "np-aio-500", label: "500 g · 2 packs", netWeight: "2 × 250 g", grams: 500, packs: 2, price: 289, mrp: 298, sku: "NP-AIO-2X250G", inStock: true },
  { id: "np-aio-1000", label: "1 kg · 4 packs", netWeight: "4 × 250 g", grams: 1000, packs: 4, price: 559, mrp: 596, sku: "NP-AIO-4X250G", inStock: true },
] as const;

export const DEFAULT_PACK: PackId = "np-aio-250";

export const PRODUCT = {
  name: "Nectar Pure All-in-1 Masala",
  shortName: "All-in-1 Masala",
  brand: "Nectar Pure",
  image: "/product/pack-front.png",
  thumb: "/product/pack-thumb.webp",
} as const;

export const SHIPPING = {
  deliveryFee: 40, // charged only on a single 250 g pouch
  freeFromPouches: 2, // 2 × 250 g, or any 500 g / 1 kg option, ships free
  deliveryEstimate: "3–7 working days",
  // Parcel size sent to the delivery partner.
  parcel: { kgPerPouch: 0.27, lengthCm: 24, breadthCm: 18, cmPerPouch: 3 },
} as const;

/** Hard limit that keeps a single order sane and protects the APIs from abuse. */
export const LIMITS = { maxPouches: 80 } as const;

export function getPack(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}

export type PricedLine = {
  packId: PackId;
  sku: string;
  name: string;
  netWeight: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
};

export type Totals = {
  pouches: number;
  netWeight: string; // e.g. "750 g"
  lines: PricedLine[];
  subtotal: number;
  mrp: number;
  saving: number;
  deliveryFee: number;
  total: number;
  /** How many more 250 g pouches earn free delivery (0 once it's free). */
  packsToFreeDelivery: number;
  /** Selling price per 100 g, in rupees. */
  per100g: number;
};

export function netWeightLabel(pouches: number): string {
  const grams = pouches * 250;
  return grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`;
}

/** Clamps anything to a valid number of 250 g pouches (0 = empty cart). */
export function cleanPouches(n: unknown): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(LIMITS.maxPouches, Math.floor(n)));
}

/**
 * Everything is sold in 250 g pouches, and quantity always gets the best bundle:
 * 2 pouches are priced as the 500 g pack and 4 as the 1 kg pack. So 3 pouches are
 * 500 g + 250 g, 5 are 1 kg + 250 g, and so on.
 */
export function computeTotals(rawPouches: number, disabledPackIds: readonly string[] = []): Totals {
  const pouches = cleanPouches(rawPouches);
  const lines: PricedLine[] = [];
  let left = pouches;
  for (const pack of [...PACKS].sort((a, b) => b.packs - a.packs)) {
    if (disabledPackIds.includes(pack.id)) continue;
    const qty = pack.inStock ? Math.floor(left / pack.packs) : 0;
    if (qty === 0) continue;
    left -= qty * pack.packs;
    lines.push({
      packId: pack.id,
      sku: pack.sku,
      name: `${PRODUCT.shortName} — ${pack.netWeight}`,
      netWeight: pack.netWeight,
      qty,
      unitPrice: pack.price,
      lineTotal: pack.price * qty,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const mrp = lines.reduce((s, l) => s + getPack(l.packId)!.mrp * l.qty, 0);
  const deliveryFee = pouches === 0 || pouches >= SHIPPING.freeFromPouches ? 0 : SHIPPING.deliveryFee;

  return {
    pouches,
    netWeight: netWeightLabel(pouches),
    lines,
    subtotal,
    mrp,
    saving: mrp - subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    packsToFreeDelivery: pouches === 0 ? SHIPPING.freeFromPouches : Math.max(0, SHIPPING.freeFromPouches - pouches),
    per100g: pouches === 0 ? 0 : Math.round((subtotal / (pouches * 2.5)) * 100) / 100,
  };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatINR = (n: number) => inr.format(n);
