import { json } from "@/lib/http";
import { getPublicInventory } from "@/lib/inventory";

export const runtime = "nodejs";

export async function GET() {
  try {
    const inventory = await getPublicInventory();
    return json(inventory);
  } catch (err) {
    console.error("[api/inventory]", (err as Error).message);
    return json({
      inStock: true,
      availablePouches: 50,
      isLowStock: false,
      lowStockThreshold: 20,
      packs: {
        "np-aio-250": { inStock: true, maxQty: 50 },
        "np-aio-500": { inStock: true, maxQty: 25 },
        "np-aio-1000": { inStock: true, maxQty: 12 },
      },
    });
  }
}
