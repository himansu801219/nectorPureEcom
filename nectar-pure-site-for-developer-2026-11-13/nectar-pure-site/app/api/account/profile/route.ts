import type { NextRequest } from "next/server";
import { customerFromRequest, saveProfile } from "@/lib/account";
import { guardPost, json, fail } from "@/lib/http";
import { profileSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "account-profile", 20, 60_000);
  if (guard.error) return guard.error;

  try {
    const customer = await customerFromRequest(req);
    if (!customer) return fail("Not signed in", 401);

    const parsed = profileSchema.safeParse(guard.body);
    if (!parsed.success) return fail("Please check your details and try again.", 422);

    await saveProfile(customer.id, parsed.data);
    return json({ ok: true });
  } catch (err) {
    console.error("[account/profile]", (err as Error).message);
    return fail("Couldn't save your details. Please try again.", 502);
  }
}
