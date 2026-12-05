import "server-only";

/**
 * Cloudflare Turnstile: a free, privacy-friendly "are you a human?" check that is
 * usually invisible. The browser gets a one-time token; the server confirms it
 * with Cloudflare before sending an email or a sign-in code.
 *
 * Switched on by TURNSTILE_SECRET_KEY (server) and NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser).
 * Without them (e.g. on your own computer) the check is skipped.
 */
const secret = () => (process.env.TURNSTILE_SECRET_KEY ?? "").trim();

export const turnstileEnabled = () => secret() !== "";

/** Reads the token a form sent (field `turnstileToken`), if any. */
export const tokenFrom = (body: unknown) => {
  const t = (body as { turnstileToken?: unknown } | null)?.turnstileToken;
  return typeof t === "string" && t.length > 0 && t.length <= 2048 ? t : "";
};

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (!token) return false;
  try {
    const form = new URLSearchParams({ secret: secret(), response: token });
    if (ip && ip !== "unknown") form.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // If the check itself can't run, refuse: these routes send email, so failing open would invite abuse.
    return false;
  }
}
