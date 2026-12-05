"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field, SelectField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { TurnstileBox, useTurnstile } from "@/components/ui/Turnstile";
import { AccountSkeleton } from "@/components/ui/Skeleton";
import { formatINR } from "@/lib/products";
import { INDIAN_STATES, profileSchema, type ProfileInput } from "@/lib/validation";
import { account as copy, checkout as checkoutCopy, track as trackCopy } from "@/content/site-copy";

type Address = Pick<ProfileInput, "house" | "area" | "landmark" | "city" | "state" | "pincode">;
type Customer = { email: string; name: string | null; phone: string | null; address: Address | null };
type Order = {
  id: string;
  createdAt: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  trackingUrl: string | null;
  courier: string | null;
  total: number;
  items: { name: string; qty: number }[];
};

const card = "rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7";
const primary = "flex min-h-12 w-full items-center justify-center rounded-full bg-forest px-6 font-display text-lg font-bold text-white transition hover:bg-forest-deep disabled:opacity-60";

async function post<T>(url: string, body: unknown): Promise<{ ok: boolean; data: T & { error?: string } }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

function Problem({ text }: { text: string | null }) {
  return (
    <div aria-live="assertive">
      {text && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-cream p-4 font-medium text-purity-red ring-1 ring-purity-red/30">
          <Icon name="alert" className="mt-0.5 shrink-0" /> {text}
        </p>
      )}
    </div>
  );
}

function SignIn({ onSignedIn, isCheckoutNext }: { onSignedIn: () => void; isCheckoutNext?: boolean }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ts = useTurnstile();

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    const r = await post<{ devCode?: string }>("/api/account/code", { email, turnstileToken: ts.token() }).catch(() => null);
    ts.reset(); // Turnstile tokens work once.
    setBusy(false);
    if (!r?.ok) {
      setError(r?.data.error || copy.genericError);
      return;
    }
    setDevCode(r.data.devCode ?? null);
    setCode("");
    setSent(true);
  };

  const submitEmail = (e: FormEvent) => {
    e.preventDefault();
    if (!busy) void sendCode();
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await post("/api/account/verify", { email, code }).catch(() => null);
    setBusy(false);
    if (r?.ok) onSignedIn();
    else setError(r?.data.error || copy.genericError);
  };

  if (!sent) {
    return (
      <form noValidate onSubmit={submitEmail} className={`mt-8 ${card}`}>
        {isCheckoutNext && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl bg-leaf p-4 text-sm font-medium text-forest-deep ring-1 ring-forest/20">
            <Icon name="lock" size={20} className="mt-0.5 shrink-0 text-forest" />
            <div>
              <p className="font-bold text-forest-deep">Account sign-in required to order</p>
              <p className="mt-0.5 text-xs text-forest-deep/80">
                Please enter your email to receive a secure 6-digit login code. Your selected items remain safe in your cart.
              </p>
            </div>
          </div>
        )}
        <Field id="account-email" label={copy.emailLabel} type="email" inputMode="email" autoComplete="email" maxLength={120} hint={copy.emailHint} value={email} onChange={(e) => setEmail(e.target.value)} />
        <TurnstileBox ts={ts} className="mt-4" />
        <Problem text={error} />
        <button type="submit" disabled={busy} className={`mt-5 ${primary}`}>{busy ? copy.sending : copy.sendCode}</button>
        <p className="mt-4 text-sm text-ink/70">
          {copy.privacyNotice}{" "}
          <Link href="/privacy-policy" className="font-semibold text-forest underline underline-offset-2">{copy.privacyLink}</Link>.
        </p>
      </form>
    );
  }

  return (
    <form noValidate onSubmit={submitCode} className={`mt-8 ${card}`}>
      {isCheckoutNext && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-leaf px-3 py-2 text-xs font-semibold text-forest-deep">
          <Icon name="lock" size={16} className="shrink-0 text-forest" />
          <span>Almost there! Enter the code to proceed straight to checkout.</span>
        </div>
      )}
      <p className="text-ink/80">{copy.codeSent(email)}</p>
      {devCode && <p className="mt-3 rounded-xl bg-leaf px-3 py-2 text-sm font-semibold text-forest-deep">{copy.devCode(devCode)}</p>}
      <Field
        id="account-code"
        label={copy.codeLabel}
        className="mt-4"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
      />
      <TurnstileBox ts={ts} className="mt-4" />
      <Problem text={error} />
      <button type="submit" disabled={busy} className={`mt-5 ${primary}`}>{busy ? copy.verifying : copy.verify}</button>
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-semibold text-forest">
        <button type="button" disabled={busy} onClick={() => void sendCode()} className="min-h-11 underline underline-offset-4">{copy.resend}</button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setSent(false);
            setError(null);
          }}
          className="min-h-11 underline underline-offset-4"
        >
          {copy.changeEmail}
        </button>
      </div>
    </form>
  );
}

function Orders({ orders }: { orders: Order[] }) {
  return (
    <section aria-labelledby="orders-title" className={card}>
      <h2 id="orders-title" className="text-2xl">{copy.ordersTitle}</h2>
      {orders.length === 0 ? (
        <>
          <p className="mt-2 text-ink/75">{copy.noOrders}</p>
          <Link href="/#buy" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-forest px-6 font-display font-bold text-white">{copy.shop}</Link>
        </>
      ) : (
        <ul className="mt-4 divide-y divide-ink/10">
          {orders.map((o) => (
            <li key={o.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-lg font-bold">{o.id}</p>
                <p className="text-sm text-ink/70">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              <p className="mt-1 text-ink/80">{o.items.map((i) => (i.qty > 1 ? `${i.name} × ${i.qty}` : i.name)).join(", ")}</p>
              <p className="mt-1 text-ink/80">
                {formatINR(o.total)} · {trackCopy.payment[o.paymentStatus] ?? o.paymentStatus} · <span className="font-semibold text-forest">{trackCopy.statuses[o.fulfilmentStatus] ?? o.fulfilmentStatus}</span>
              </p>
              {o.courier && <p className="mt-1 text-sm text-ink/70">{trackCopy.courier}: {o.courier}</p>}
              {o.trackingUrl && (
                <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-forest underline underline-offset-4">
                  <Icon name="truck" size={18} /> {trackCopy.trackingLink}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Details({ customer, onSaved }: { customer: Customer; onSaved?: () => void }) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    defaultValues: {
      name: customer.name ?? "",
      phone: customer.phone ?? "",
      house: customer.address?.house ?? "",
      area: customer.address?.area ?? "",
      landmark: customer.address?.landmark ?? "",
      city: customer.address?.city ?? "",
      pincode: customer.address?.pincode ?? "",
      state: (customer.address?.state ?? "") as ProfileInput["state"],
    },
  });

  // Keep form in sync when customer is refreshed from database
  useEffect(() => {
    reset({
      name: customer.name ?? "",
      phone: customer.phone ?? "",
      house: customer.address?.house ?? "",
      area: customer.address?.area ?? "",
      landmark: customer.address?.landmark ?? "",
      city: customer.address?.city ?? "",
      pincode: customer.address?.pincode ?? "",
      state: (customer.address?.state ?? "") as ProfileInput["state"],
    });
  }, [customer, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSaved(false);
    setError(null);
    const r = await post("/api/account/profile", values).catch(() => null);
    if (r?.ok) {
      setSaved(true);
      onSaved?.();
    } else {
      setError(r?.data.error || copy.genericError);
    }
  });

  const f = checkoutCopy.fields;
  return (
    <section aria-labelledby="details-title" className={card}>
      <h2 id="details-title" className="text-2xl">{copy.detailsTitle}</h2>
      <p className="mt-1 text-sm text-ink/70">{copy.detailsHint}</p>
      <form noValidate onSubmit={onSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="profile-name" label={f.name} autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Field id="profile-phone" label={f.phone} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={16} error={errors.phone?.message} {...register("phone")} />
        <Field id="profile-house" label={f.house} autoComplete="address-line1" error={errors.house?.message} {...register("house")} />
        <Field id="profile-area" label={f.area} autoComplete="address-line2" error={errors.area?.message} {...register("area")} />
        <Field id="profile-landmark" label={f.landmark} autoComplete="address-line3" error={errors.landmark?.message} {...register("landmark")} />
        <Field id="profile-pincode" label={f.pincode} inputMode="numeric" autoComplete="postal-code" maxLength={6} error={errors.pincode?.message} {...register("pincode")} />
        <Field id="profile-city" label={f.city} autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
        <SelectField id="profile-state" label={f.state} autoComplete="address-level1" options={INDIAN_STATES} error={errors.state?.message} {...register("state")} />
        <div className="sm:col-span-2">
          <Problem text={error} />
          <button type="submit" disabled={isSubmitting} className={primary}>{copy.save}</button>
          <p aria-live="polite" className="mt-2 text-center text-sm font-semibold text-forest">{saved ? copy.saved : ""}</p>
        </div>
      </form>
    </section>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const r = await post("/api/account/delete", { confirm: "DELETE" }).catch(() => null);
    setBusy(false);
    if (r?.ok) onDeleted();
    else setError(r?.data.error || copy.genericError);
  };

  return (
    <section aria-labelledby="delete-title" className={card}>
      <h2 id="delete-title" className="text-xl">{copy.deleteTitle}</h2>
      <p className="mt-1 text-sm text-ink/75">{copy.deleteBody}</p>
      <Problem text={error} />
      {asking ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => void confirm()} className="min-h-11 rounded-full bg-purity-red px-5 font-display font-bold text-white disabled:opacity-60">{copy.deleteConfirm}</button>
          <button type="button" disabled={busy} onClick={() => setAsking(false)} className="min-h-11 rounded-full px-5 font-display font-bold ring-1 ring-ink/20">{copy.deleteCancel}</button>
        </div>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className="mt-3 min-h-11 font-semibold text-purity-red underline underline-offset-4">{copy.deleteTitle}</button>
      )}
    </section>
  );
}

export function AccountClient({ enabled, isCheckoutNext }: { enabled: boolean; isCheckoutNext?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "out" | "in" | "error">(enabled ? "loading" : "out");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (res.status === 401) {
        setCustomer(null);
        setState("out");
        return;
      }
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { customer: Customer; orders: Order[] };
      setCustomer(data.customer);
      setOrders(data.orders);
      setState("in");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    // Fetched from the browser so this page can stay static and a session never reaches a cache.
    if (enabled) void load();
  }, [enabled, load]);

  const signedIn = () => {
    // Only this exact value is accepted, so a crafted link can't send someone to another site.
    if (isCheckoutNext || new URLSearchParams(window.location.search).get("next") === "checkout") router.replace("/checkout");
    else void load();
  };

  const signedOut = () => {
    setCustomer(null);
    setOrders([]);
    setState("out");
  };

  if (!enabled) {
    return (
      <div className={`mt-8 ${card}`}>
        <p className="text-ink/80">{copy.unavailable}</p>
        <Link href="/#buy" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-forest px-6 font-display font-bold text-white">{copy.shop}</Link>
      </div>
    );
  }
  if (state === "loading") return <div className="mt-8" aria-busy="true"><AccountSkeleton /></div>;
  if (state === "error") return <div className="mt-8"><Problem text={copy.genericError} /></div>;
  if (state === "out" || !customer) return <SignIn onSignedIn={signedIn} isCheckoutNext={isCheckoutNext} />;

  return (
    <div className="mt-8 space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 ${card}`}>
        <div className="min-w-0">
          <p className="font-display text-xl font-bold">{copy.hello(customer.name)}</p>
          <p className="break-all text-ink/70">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void post("/api/account/logout", {}).finally(signedOut)}
          className="min-h-11 rounded-full px-5 font-display font-bold ring-1 ring-ink/20 transition hover:bg-cream"
        >
          {copy.signOut}
        </button>
      </div>
      <Orders orders={orders} />
      <Details customer={customer} onSaved={load} />
      <DeleteAccount onDeleted={signedOut} />
    </div>
  );
}
