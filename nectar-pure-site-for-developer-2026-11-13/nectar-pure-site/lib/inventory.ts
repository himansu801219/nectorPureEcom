import "server-only";
import { db } from "./orders";
import { PACKS, LIMITS, type PackId } from "./products";

export type InventoryItem = {
  id: string; // "pouch-250g" | "np-aio-250" | "np-aio-500" | "np-aio-1000"
  name: string;
  sku: string;
  stock: number;
  low_stock_threshold: number;
  in_stock: boolean;
  updated_at?: string;
};

export type InventoryLog = {
  id: number;
  at: string;
  item_id: string;
  change: number;
  balance: number;
  reason: string;
  reference: string | null;
  admin_email: string | null;
  note: string | null;
};

export type PublicInventoryState = {
  inStock: boolean;
  availablePouches: number;
  isLowStock: boolean;
  lowStockThreshold: number;
  packs: Record<
    PackId,
    {
      inStock: boolean;
      maxQty: number;
    }
  >;
  disabledPackIds: PackId[];
};

const MASTER_ID = "pouch-250g";

const DEFAULT_ITEMS: InventoryItem[] = [
  {
    id: MASTER_ID,
    name: "All-in-1 Masala 250 g Pouch (Master Stock)",
    sku: "NP-POUCH-250G",
    stock: 250,
    low_stock_threshold: 20,
    in_stock: true,
  },
  {
    id: "np-aio-250",
    name: "All-in-1 Masala 250 g",
    sku: "NP-AIO-250G",
    stock: 250,
    low_stock_threshold: 20,
    in_stock: true,
  },
  {
    id: "np-aio-500",
    name: "All-in-1 Masala 500 g (2 packs)",
    sku: "NP-AIO-2X250G",
    stock: 125,
    low_stock_threshold: 10,
    in_stock: true,
  },
  {
    id: "np-aio-1000",
    name: "All-in-1 Masala 1 kg (4 packs)",
    sku: "NP-AIO-4X250G",
    stock: 62,
    low_stock_threshold: 5,
    in_stock: true,
  },
];

/* ---------- In-memory store for local development only ---------- */
const memoryInventory: Map<string, InventoryItem> =
  ((globalThis as Record<string, unknown>).__npInventory as Map<string, InventoryItem>) ??
  new Map(DEFAULT_ITEMS.map((i) => [i.id, { ...i }]));
(globalThis as Record<string, unknown>).__npInventory = memoryInventory;

const memoryLogs: InventoryLog[] =
  ((globalThis as Record<string, unknown>).__npInventoryLogs as InventoryLog[]) ?? [
    {
      id: 1,
      at: new Date(Date.now() - 86_400_000 * 3).toISOString(),
      item_id: MASTER_ID,
      change: 250,
      balance: 250,
      reason: "Initial Stock / Batch #2026-NOV-01",
      reference: "BATCH-01",
      admin_email: "system",
      note: "Initial warehouse physical stock allocation",
    },
  ];
(globalThis as Record<string, unknown>).__npInventoryLogs = memoryLogs;

/** Seeds default items in Supabase if the inventory table is empty. */
async function ensureDbInventory(): Promise<void> {
  const sb = db();
  if (!sb) return;
  try {
    const { data, error } = await sb.from("inventory").select("id").limit(1);
    if (!error && (!data || data.length === 0)) {
      await sb.from("inventory").insert(DEFAULT_ITEMS);
      await sb.from("inventory_logs").insert({
        item_id: MASTER_ID,
        change: 250,
        balance: 250,
        reason: "Initial Stock / Batch #2026-NOV-01",
        reference: "BATCH-01",
        admin_email: "system",
        note: "Initial warehouse physical stock allocation",
      });
    }
  } catch {
    // If table doesn't exist yet, gracefully continue
  }
}

/** Fetches all inventory items from the database (or in-memory store). */
export async function fetchInventoryItems(): Promise<InventoryItem[]> {
  const sb = db();
  if (!sb) {
    return Array.from(memoryInventory.values());
  }
  try {
    await ensureDbInventory();
    const { data, error } = await sb.from("inventory").select("*").order("id");
    if (error || !data || data.length === 0) {
      return Array.from(memoryInventory.values());
    }
    return data as InventoryItem[];
  } catch {
    return Array.from(memoryInventory.values());
  }
}

/** Gets the public storefront inventory state. */
export async function getPublicInventory(): Promise<PublicInventoryState> {
  const items = await fetchInventoryItems();
  const master = items.find((i) => i.id === MASTER_ID) ?? DEFAULT_ITEMS[0];
  const availablePouches = Math.max(0, master.stock);
  const inStock = master.in_stock && availablePouches > 0;
  const isLowStock = inStock && availablePouches <= master.low_stock_threshold;

  const packsRecord = {} as PublicInventoryState["packs"];
  const disabledPackIds: PackId[] = [];

  for (const pack of PACKS) {
    const packItem = items.find((i) => i.id === pack.id);
    const isManuallyEnabled = packItem ? packItem.in_stock : true;
    const packInStock = inStock && isManuallyEnabled && availablePouches >= pack.packs;
    if (!packInStock || !isManuallyEnabled) {
      disabledPackIds.push(pack.id);
    }
    const maxQty = Math.min(LIMITS.maxPouches, Math.floor(availablePouches / pack.packs));
    packsRecord[pack.id] = {
      inStock: packInStock,
      maxQty,
    };
  }

  return {
    inStock,
    availablePouches,
    isLowStock,
    lowStockThreshold: master.low_stock_threshold,
    packs: packsRecord,
    disabledPackIds,
  };
}

/** Checks whether a specific number of pouches can be fulfilled. */
export async function checkStock(
  pouchesNeeded: number,
  packId?: string,
): Promise<{ ok: boolean; available: number; error?: string }> {
  if (pouchesNeeded <= 0) return { ok: true, available: 0 };
  const items = await fetchInventoryItems();
  const master = items.find((i) => i.id === MASTER_ID) ?? DEFAULT_ITEMS[0];

  if (!master.in_stock || master.stock <= 0) {
    return {
      ok: false,
      available: 0,
      error: "All-in-1 Masala is currently sold out. A fresh batch is in production.",
    };
  }

  if (packId) {
    const packItem = items.find((i) => i.id === packId);
    if (packItem && !packItem.in_stock) {
      return {
        ok: false,
        available: 0,
        error: `The ${packItem.name} option is currently unavailable. Please select another pack size.`,
      };
    }
  }

  if (master.stock < pouchesNeeded) {
    return {
      ok: false,
      available: master.stock,
      error: `Only ${master.stock} ${master.stock === 1 ? "pack is" : "packs are"} currently available in stock.`,
    };
  }

  return { ok: true, available: master.stock };
}

/**
 * Deducts pouches from master stock for a paid order.
 * Idempotent: will not double-deduct for the same order reference.
 */
export async function deductStock(
  pouches: number,
  orderId: string,
  channel = "website",
  adminEmail?: string,
): Promise<{ ok: boolean; balance: number }> {
  if (pouches <= 0) return { ok: true, balance: 0 };

  const sb = db();
  if (!sb) {
    // Check if already deducted in memory
    const existing = memoryLogs.find((l) => l.reference === orderId && l.change < 0);
    const master = memoryInventory.get(MASTER_ID) ?? { ...DEFAULT_ITEMS[0] };
    if (existing) return { ok: true, balance: master.stock };

    const newStock = Math.max(0, master.stock - pouches);
    master.stock = newStock;
    master.updated_at = new Date().toISOString();
    memoryInventory.set(MASTER_ID, master);

    // Update pack representations
    for (const p of PACKS) {
      const item = memoryInventory.get(p.id);
      if (item) {
        item.stock = Math.floor(newStock / p.packs);
        item.updated_at = new Date().toISOString();
      }
    }

    const log: InventoryLog = {
      id: memoryLogs.length + 1,
      at: new Date().toISOString(),
      item_id: MASTER_ID,
      change: -pouches,
      balance: newStock,
      reason: channel === "whatsapp" ? "WhatsApp order sale" : "Online order sale",
      reference: orderId,
      admin_email: adminEmail ?? null,
      note: `Fulfilled ${pouches} × 250 g pouches for Order ${orderId}`,
    };
    memoryLogs.unshift(log);
    return { ok: true, balance: newStock };
  }

  try {
    await ensureDbInventory();
    // Check idempotency in DB
    const { data: existing } = await sb
      .from("inventory_logs")
      .select("id")
      .eq("reference", orderId)
      .lt("change", 0)
      .maybeSingle();

    if (existing) {
      const { data: current } = await sb.from("inventory").select("stock").eq("id", MASTER_ID).single();
      return { ok: true, balance: current?.stock ?? 0 };
    }

    const { data: masterRow } = await sb.from("inventory").select("*").eq("id", MASTER_ID).single();
    if (!masterRow) return { ok: false, balance: 0 };

    const currentStock = masterRow.stock as number;
    const newStock = Math.max(0, currentStock - pouches);

    await sb.from("inventory").update({ stock: newStock, updated_at: new Date().toISOString() }).eq("id", MASTER_ID);

    // Update packs
    for (const p of PACKS) {
      await sb
        .from("inventory")
        .update({ stock: Math.floor(newStock / p.packs), updated_at: new Date().toISOString() })
        .eq("id", p.id);
    }

    await sb.from("inventory_logs").insert({
      item_id: MASTER_ID,
      change: -pouches,
      balance: newStock,
      reason: channel === "whatsapp" ? "WhatsApp order sale" : "Online order sale",
      reference: orderId,
      admin_email: adminEmail ?? null,
      note: `Fulfilled ${pouches} × 250 g pouches for Order ${orderId}`,
    });

    return { ok: true, balance: newStock };
  } catch (err) {
    console.error("[inventory] deductStock failed:", (err as Error).message);
    return { ok: false, balance: 0 };
  }
}

/**
 * Restores stock when an order is cancelled or refunded.
 * Idempotent: will not double-restore for the same order reference.
 */
export async function restoreStock(
  pouches: number,
  orderId: string,
  reason = "order_cancelled",
  adminEmail?: string,
): Promise<{ ok: boolean; balance: number }> {
  if (pouches <= 0) return { ok: true, balance: 0 };

  const sb = db();
  if (!sb) {
    const existing = memoryLogs.find((l) => l.reference === `${orderId}-restore`);
    const master = memoryInventory.get(MASTER_ID) ?? { ...DEFAULT_ITEMS[0] };
    if (existing) return { ok: true, balance: master.stock };

    const newStock = master.stock + pouches;
    master.stock = newStock;
    master.updated_at = new Date().toISOString();
    memoryInventory.set(MASTER_ID, master);

    for (const p of PACKS) {
      const item = memoryInventory.get(p.id);
      if (item) item.stock = Math.floor(newStock / p.packs);
    }

    const log: InventoryLog = {
      id: memoryLogs.length + 1,
      at: new Date().toISOString(),
      item_id: MASTER_ID,
      change: pouches,
      balance: newStock,
      reason: reason === "order_refunded" ? "Order Refund Restock" : "Cancelled Order Restock",
      reference: `${orderId}-restore`,
      admin_email: adminEmail ?? null,
      note: `Returned ${pouches} × 250 g pouches to stock for Order ${orderId}`,
    };
    memoryLogs.unshift(log);
    return { ok: true, balance: newStock };
  }

  try {
    await ensureDbInventory();
    const restoreRef = `${orderId}-restore`;
    const { data: existing } = await sb
      .from("inventory_logs")
      .select("id")
      .eq("reference", restoreRef)
      .maybeSingle();

    if (existing) {
      const { data: current } = await sb.from("inventory").select("stock").eq("id", MASTER_ID).single();
      return { ok: true, balance: current?.stock ?? 0 };
    }

    const { data: masterRow } = await sb.from("inventory").select("*").eq("id", MASTER_ID).single();
    if (!masterRow) return { ok: false, balance: 0 };

    const currentStock = masterRow.stock as number;
    const newStock = currentStock + pouches;

    await sb.from("inventory").update({ stock: newStock, updated_at: new Date().toISOString() }).eq("id", MASTER_ID);

    for (const p of PACKS) {
      await sb
        .from("inventory")
        .update({ stock: Math.floor(newStock / p.packs), updated_at: new Date().toISOString() })
        .eq("id", p.id);
    }

    await sb.from("inventory_logs").insert({
      item_id: MASTER_ID,
      change: pouches,
      balance: newStock,
      reason: reason === "order_refunded" ? "Order Refund Restock" : "Cancelled Order Restock",
      reference: restoreRef,
      admin_email: adminEmail ?? null,
      note: `Returned ${pouches} × 250 g pouches to stock for Order ${orderId}`,
    });

    return { ok: true, balance: newStock };
  } catch (err) {
    console.error("[inventory] restoreStock failed:", (err as Error).message);
    return { ok: false, balance: 0 };
  }
}

export type AdjustStockParams = {
  action: "restock" | "set" | "damage" | "threshold" | "toggle";
  qty?: number;
  threshold?: number;
  targetId?: string;
  inStock?: boolean;
  reason: string;
  reference?: string;
  note?: string;
  adminEmail: string;
};

/**
 * Handles manual stock adjustments, restocks, threshold updates, and pack toggles from the admin panel.
 */
export async function adjustStock(params: AdjustStockParams): Promise<{ ok: boolean; balance: number; error?: string }> {
  const sb = db();
  const targetId = params.targetId || MASTER_ID;

  if (!sb) {
    const item = memoryInventory.get(targetId);
    if (!item) return { ok: false, balance: 0, error: "Item not found" };

    let change = 0;
    let newBalance = item.stock;

    if (params.action === "restock") {
      const add = Math.max(1, Math.floor(params.qty || 0));
      change = add;
      newBalance = item.stock + add;
      item.stock = newBalance;
    } else if (params.action === "set") {
      const exact = Math.max(0, Math.floor(params.qty ?? item.stock));
      change = exact - item.stock;
      newBalance = exact;
      item.stock = exact;
    } else if (params.action === "damage") {
      const sub = Math.max(1, Math.floor(params.qty || 0));
      change = -sub;
      newBalance = Math.max(0, item.stock - sub);
      item.stock = newBalance;
    } else if (params.action === "threshold") {
      item.low_stock_threshold = Math.max(1, Math.floor(params.threshold || 20));
    } else if (params.action === "toggle") {
      item.in_stock = typeof params.inStock === "boolean" ? params.inStock : !item.in_stock;
    }

    item.updated_at = new Date().toISOString();
    memoryInventory.set(targetId, item);

    // If master stock changed, synchronize individual pack stocks
    if (targetId === MASTER_ID && change !== 0) {
      for (const p of PACKS) {
        const packItem = memoryInventory.get(p.id);
        if (packItem) packItem.stock = Math.floor(newBalance / p.packs);
      }
    }

    if (change !== 0 || params.action === "threshold" || params.action === "toggle") {
      memoryLogs.unshift({
        id: memoryLogs.length + 1,
        at: new Date().toISOString(),
        item_id: targetId,
        change,
        balance: newBalance,
        reason: params.reason,
        reference: params.reference?.trim() || null,
        admin_email: params.adminEmail,
        note: params.note?.trim() || null,
      });
    }

    return { ok: true, balance: newBalance };
  }

  try {
    await ensureDbInventory();
    const { data: itemRow, error: itemErr } = await sb.from("inventory").select("*").eq("id", targetId).single();
    if (itemErr || !itemRow) return { ok: false, balance: 0, error: "Item not found" };

    let change = 0;
    let newBalance = itemRow.stock as number;
    const updates: Partial<InventoryItem> = { updated_at: new Date().toISOString() };

    if (params.action === "restock") {
      const add = Math.max(1, Math.floor(params.qty || 0));
      change = add;
      newBalance = (itemRow.stock as number) + add;
      updates.stock = newBalance;
    } else if (params.action === "set") {
      const exact = Math.max(0, Math.floor(params.qty ?? itemRow.stock));
      change = exact - (itemRow.stock as number);
      newBalance = exact;
      updates.stock = exact;
    } else if (params.action === "damage") {
      const sub = Math.max(1, Math.floor(params.qty || 0));
      change = -sub;
      newBalance = Math.max(0, (itemRow.stock as number) - sub);
      updates.stock = newBalance;
    } else if (params.action === "threshold") {
      updates.low_stock_threshold = Math.max(1, Math.floor(params.threshold || 20));
    } else if (params.action === "toggle") {
      updates.in_stock = typeof params.inStock === "boolean" ? params.inStock : !itemRow.in_stock;
    }

    await sb.from("inventory").update(updates).eq("id", targetId);

    if (targetId === MASTER_ID && change !== 0) {
      for (const p of PACKS) {
        await sb
          .from("inventory")
          .update({ stock: Math.floor(newBalance / p.packs), updated_at: new Date().toISOString() })
          .eq("id", p.id);
      }
    }

    if (change !== 0 || params.action === "threshold" || params.action === "toggle") {
      await sb.from("inventory_logs").insert({
        item_id: targetId,
        change,
        balance: newBalance,
        reason: params.reason,
        reference: params.reference?.trim() || null,
        admin_email: params.adminEmail,
        note: params.note?.trim() || null,
      });
    }

    return { ok: true, balance: newBalance };
  } catch (err) {
    console.error("[inventory] adjustStock failed:", (err as Error).message);
    return { ok: false, balance: 0, error: "Couldn't update inventory in database." };
  }
}

/** Fetches recent inventory movement history. */
export async function fetchInventoryLogs(limit = 100): Promise<InventoryLog[]> {
  const sb = db();
  if (!sb) {
    return memoryLogs.slice(0, limit);
  }
  try {
    await ensureDbInventory();
    const { data, error } = await sb
      .from("inventory_logs")
      .select("*")
      .order("at", { ascending: false })
      .limit(limit);
    if (error || !data) {
      return memoryLogs.slice(0, limit);
    }
    return data as InventoryLog[];
  } catch {
    return memoryLogs.slice(0, limit);
  }
}
