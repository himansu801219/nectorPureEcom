import type { NextRequest } from "next/server";
import { z } from "zod";
import { clearSessionCookie, customerFromRequest, deleteCustomer } from "@/lib/account";
import { guardPost, json, fail } from "@/lib/http";

export const runtime = "nodejs";

const confirmSchema = z.object({ confirm: z.literal("DELETE") });

// The customer's right to erasure under the DPDP Act, without having to write to anyone.
export async function POST(req: NextRequest) {
  const guard = await guardPost(req, "account-delete", 5, 60_000);
  if (guard.error) return guard.error;
  if (!confirmSchema.safeParse(guard.body).success) return fail("Please confirm", 422);

  try {
    const customer = await customerFromRequest(req);
    if (!customer) return fail("Not signed in", 401);

    await deleteCustomer(customer.id);
    const res = json({ ok: true });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    console.error("[account/delete]", (err as Error).message);
    return fail("Couldn't delete your account. Please try again.", 502);
  }
}
