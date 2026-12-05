import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./orders";
import type { ContactInput } from "./validation";

// Contact-form messages, kept so they can be read and answered from the admin panel.
// The privacy policy promises they are deleted once dealt with: the admin can delete them.

export type MessageStatus = "new" | "replied" | "archived";
export type ContactMessage = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: MessageStatus;
};

const memory: Map<string, ContactMessage> =
  ((globalThis as Record<string, unknown>).__npMessages as Map<string, ContactMessage>) ?? new Map();
(globalThis as Record<string, unknown>).__npMessages = memory;

const TABLE = "contact_messages";

/** Saves a contact message. Returns false (never throws) so the email can still go out. */
export async function saveContactMessage(c: ContactInput): Promise<boolean> {
  const row = { name: c.name, email: c.email, phone: c.phone || null, message: c.message, status: "new" as const };
  try {
    const sb = db();
    if (!sb) {
      const id = randomUUID();
      memory.set(id, { id, created_at: new Date().toISOString(), ...row });
      return true;
    }
    const { error } = await sb.from(TABLE).insert(row);
    if (error) throw new Error(error.message);
    return true;
  } catch (err) {
    console.error("[messages] save failed:", (err as Error).message);
    return false;
  }
}

export async function listMessages(status: MessageStatus | "all", limit = 200): Promise<ContactMessage[]> {
  const sb = db();
  if (!sb) {
    return [...memory.values()]
      .filter((m) => status === "all" || m.status === status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  let q = sb.from(TABLE).select("*").order("created_at", { ascending: false }).limit(limit);
  if (status !== "all") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error(`listMessages failed: ${error.message}`);
  return data as ContactMessage[];
}

export async function countNewMessages(): Promise<number> {
  const sb = db();
  if (!sb) return [...memory.values()].filter((m) => m.status === "new").length;
  const { count, error } = await sb.from(TABLE).select("id", { count: "exact", head: true }).eq("status", "new");
  if (error) throw new Error(`countNewMessages failed: ${error.message}`);
  return count ?? 0;
}

export async function setMessageStatus(id: string, status: MessageStatus): Promise<boolean> {
  const sb = db();
  if (!sb) {
    const m = memory.get(id);
    if (!m) return false;
    m.status = status;
    return true;
  }
  const { data, error } = await sb.from(TABLE).update({ status }).eq("id", id).select("id");
  if (error) throw new Error(`setMessageStatus failed: ${error.message}`);
  return (data?.length ?? 0) === 1;
}

export async function deleteMessage(id: string): Promise<boolean> {
  const sb = db();
  if (!sb) return memory.delete(id);
  const { data, error } = await sb.from(TABLE).delete().eq("id", id).select("id");
  if (error) throw new Error(`deleteMessage failed: ${error.message}`);
  return (data?.length ?? 0) === 1;
}
