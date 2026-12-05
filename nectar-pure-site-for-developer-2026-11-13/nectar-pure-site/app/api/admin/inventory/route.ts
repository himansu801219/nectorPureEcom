import type { NextRequest } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/admin/audit";
import { adminPost } from "@/lib/admin/guard";
import { fail, json } from "@/lib/http";
import { adjustStock } from "@/lib/inventory";

export const runtime = "nodejs";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("restock"),
    qty: z.number().int().min(1).max(100_000),
    reference: z.string().trim().max(80).optional(),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("set"),
    qty: z.number().int().min(0).max(100_000),
    reference: z.string().trim().max(80).optional(),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("damage"),
    qty: z.number().int().min(1).max(10_000),
    reason: z.string().trim().min(2).max(100),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("threshold"),
    threshold: z.number().int().min(1).max(5_000),
  }),
  z.object({
    action: z.literal("toggle"),
    targetId: z.string().trim().max(40),
    inStock: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  const g = await adminPost(req);
  if (g.error) return g.error;

  const parsed = schema.safeParse(g.body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid form data", 422);
  }

  const d = parsed.data;

  try {
    let result;
    if (d.action === "restock") {
      result = await adjustStock({
        action: "restock",
        qty: d.qty,
        reason: d.reference ? `Restock: Batch ${d.reference}` : "Warehouse Restock",
        reference: d.reference,
        note: d.note,
        adminEmail: g.admin.email,
      });
      await audit(g.admin.email, "inventory_restock", "pouch-250g", { added: d.qty, newBalance: result.balance, batch: d.reference });
    } else if (d.action === "set") {
      result = await adjustStock({
        action: "set",
        qty: d.qty,
        reason: "Physical Inventory Audit Recount",
        reference: d.reference,
        note: d.note,
        adminEmail: g.admin.email,
      });
      await audit(g.admin.email, "inventory_set_count", "pouch-250g", { setCount: d.qty, newBalance: result.balance });
    } else if (d.action === "damage") {
      result = await adjustStock({
        action: "damage",
        qty: d.qty,
        reason: d.reason || "Damaged / Spoilage write-off",
        note: d.note,
        adminEmail: g.admin.email,
      });
      await audit(g.admin.email, "inventory_damage", "pouch-250g", { damaged: d.qty, newBalance: result.balance, reason: d.reason });
    } else if (d.action === "threshold") {
      result = await adjustStock({
        action: "threshold",
        threshold: d.threshold,
        reason: `Updated Low-Stock Alert Threshold to ${d.threshold}`,
        adminEmail: g.admin.email,
      });
      await audit(g.admin.email, "inventory_threshold", "pouch-250g", { newThreshold: d.threshold });
    } else if (d.action === "toggle") {
      result = await adjustStock({
        action: "toggle",
        targetId: d.targetId,
        inStock: d.inStock,
        reason: `Manual pack toggle: ${d.targetId} set to ${d.inStock ? "IN STOCK" : "OUT OF STOCK"}`,
        adminEmail: g.admin.email,
      });
      await audit(g.admin.email, "inventory_toggle", d.targetId, { inStock: d.inStock });
    }

    if (!result?.ok) {
      return fail(result?.error ?? "Couldn't update stock.", 502);
    }

    return json({ ok: true, balance: result.balance });
  } catch (err) {
    console.error("[api/admin/inventory]", (err as Error).message);
    return fail("Couldn't process inventory update. Please try again.", 502);
  }
}
