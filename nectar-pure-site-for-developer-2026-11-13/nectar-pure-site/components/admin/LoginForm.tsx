"use client";
import { useState, type FormEvent } from "react";
import { TurnstileBox, useTurnstile } from "@/components/ui/Turnstile";

const input = "mt-1.5 block w-full rounded-xl border-0 bg-white px-4 py-3 text-base text-ink ring-1 ring-ink/20 focus:ring-2 focus:ring-forest focus:outline-none";
const button = "mt-5 w-full min-h-12 rounded-full bg-forest px-6 font-display text-lg font-bold text-white transition hover:bg-forest-deep disabled:opacity-60";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: string; devCode?: string };
  return { ok: res.ok, data };
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const ts = useTurnstile();

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await post("/api/admin/login/code", { email, turnstileToken: ts.token() }).catch(() => null);
    ts.reset();
    setBusy(false);
    if (!r?.ok) return setError(r?.data.error || "Something went wrong. Please try again.");
    setDevCode(r.data.devCode ?? null);
    setCode("");
    setStep("code");
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await post("/api/admin/login/verify", { email, code }).catch(() => null);
    if (r?.ok) {
      window.location.href = "/admin";
      return;
    }
    setBusy(false);
    setError(r?.data.error || "Something went wrong. Please try again.");
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-ink/10">
      {step === "email" ? (
        <form noValidate onSubmit={sendCode}>
          <label htmlFor="admin-email" className="text-sm font-semibold">Admin email</label>
          <input id="admin-email" type="email" inputMode="email" autoComplete="email" maxLength={120} required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          <TurnstileBox ts={ts} className="mt-4" />
          {error && <p role="alert" className="mt-3 text-sm font-medium text-purity-red">{error}</p>}
          <button type="submit" disabled={busy} className={button}>{busy ? "Sending…" : "Send me a sign-in code"}</button>
          <p className="mt-4 text-sm text-ink/65">If this email is on the admin list, a 6-digit code arrives within a minute. Check spam if you don&apos;t see it.</p>
        </form>
      ) : (
        <form noValidate onSubmit={verify}>
          <p className="text-ink/80">Enter the code sent to <strong>{email}</strong>. It works once and expires in 10 minutes.</p>
          {devCode && <p className="mt-3 rounded-xl bg-leaf px-3 py-2 text-sm font-semibold text-forest-deep">Test mode (no email service connected): your code is {devCode}</p>}
          <label htmlFor="admin-code" className="mt-4 block text-sm font-semibold">6-digit code</label>
          <input id="admin-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${input} tracking-[0.4em]`} />
          <TurnstileBox ts={ts} className="mt-4" />
          {error && <p role="alert" className="mt-3 text-sm font-medium text-purity-red">{error}</p>}
          <button type="submit" disabled={busy || code.length !== 6} className={button}>{busy ? "Signing in…" : "Sign in"}</button>
          <div className="mt-4 flex justify-between gap-2 text-sm font-semibold text-forest">
            <button type="button" disabled={busy} onClick={() => void sendCode()} className="min-h-11 underline underline-offset-4">Send a new code</button>
            <button type="button" disabled={busy} onClick={() => { setStep("email"); setError(null); }} className="min-h-11 underline underline-offset-4">Change email</button>
          </div>
        </form>
      )}
    </div>
  );
}
