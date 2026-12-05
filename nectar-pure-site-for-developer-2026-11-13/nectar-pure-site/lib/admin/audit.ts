import "server-only";
import { db } from "../orders";

// Activity log: every sign-in and every change made in the admin panel.
// Rows are only ever added, never edited, so it shows who changed what and when.

export type AuditEntry = { id: number; at: string; admin_email: string; action: string; target: string | null; details: Record<string, unknown> | null };

const memory: AuditEntry[] = ((globalThis as Record<string, unknown>).__npAudit as AuditEntry[]) ?? [];
(globalThis as Record<string, unknown>).__npAudit = memory;

/** Never throws: a logging problem must not block the action itself. */
export async function audit(adminEmail: string, action: string, target: string | null = null, details: Record<string, unknown> | null = null) {
  const entry = { admin_email: adminEmail.slice(0, 120), action: action.slice(0, 40), target: target?.slice(0, 80) ?? null, details };
  try {
    const sb = db();
    if (!sb) {
      memory.unshift({ id: memory.length + 1, at: new Date().toISOString(), ...entry });
      memory.length = Math.min(memory.length, 1000);
      return;
    }
    const { error } = await sb.from("admin_audit").insert(entry);
    if (error) throw new Error(error.message);
  } catch (err) {
    console.error("[admin audit]", (err as Error).message);
  }
}

export async function listAudit(limit = 200): Promise<AuditEntry[]> {
  const sb = db();
  if (!sb) return memory.slice(0, limit);
  const { data, error } = await sb.from("admin_audit").select("*").order("at", { ascending: false }).limit(limit);
  if (error) throw new Error(`listAudit failed: ${error.message}`);
  return data as AuditEntry[];
}
