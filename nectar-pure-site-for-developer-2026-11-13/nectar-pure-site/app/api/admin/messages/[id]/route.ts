import type { NextRequest } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/admin/audit";
import { adminPost } from "@/lib/admin/guard";
import { fail, json } from "@/lib/http";
import { deleteMessage, setMessageStatus } from "@/lib/messages";

export const runtime = "nodejs";

const schema = z.object({ action: z.enum(["new", "replied", "archived", "delete"]) });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await adminPost(req);
  if (g.error) return g.error;
  const id = z.uuid().safeParse((await params).id);
  const parsed = schema.safeParse(g.body);
  if (!id.success || !parsed.success) return fail("Not found", 404);
  try {
    const ok = parsed.data.action === "delete" ? await deleteMessage(id.data) : await setMessageStatus(id.data, parsed.data.action);
    if (!ok) return fail("Not found", 404);
    await audit(g.admin.email, parsed.data.action === "delete" ? "message_deleted" : "message_status", id.data, { to: parsed.data.action });
    return json({ ok: true });
  } catch (err) {
    console.error("[admin/message]", (err as Error).message);
    return fail("Couldn't save. Please try again.", 502);
  }
}
