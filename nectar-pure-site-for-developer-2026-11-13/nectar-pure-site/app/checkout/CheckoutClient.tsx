"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, m } from "framer-motion";
import { useCart } from "@/lib/cart-store";
import { computeTotals, formatINR, PRODUCT } from "@/lib/products";
import { customerSchema, INDIAN_STATES, normalisePhone, type CustomerInput } from "@/lib/validation";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/site";
import { Field, SelectField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { CheckoutSkeleton } from "@/components/ui/Skeleton";
import { account as accountCopy, checkout as copy } from "@/content/site-copy";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: unknown) => void) => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;
type PendingPayment = { orderId: string; razorpayOrderId: string; keyId: string; amount: number; prefill: Record<string, string | undefined>; signature: string };

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

// Compiled out of production builds, so the test payment screen can't reach the live site.
const TestPaymentDialog = process.env.NODE_ENV === "production" ? null : dynamic(() => import("./TestPaymentDialog"), { ssr: false });

function loadRazorpay(): Promise<RazorpayCtor> {
  const w = window as Window & { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${RAZORPAY_SRC}"]`);
    const s = existing ?? document.createElement("script");
    s.src = RAZORPAY_SRC;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay unavailable")));
    s.onerror = () => reject(new Error("Couldn't load Razorpay"));
    if (!existing) document.body.appendChild(s);
  });
}

async function postJson<T>(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

const onlyDigits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

type SavedDetails = { email: string; name: string | null; phone: string | null; address: Partial<CustomerInput> | null };

export function CheckoutClient({
  onlineEnabled,
  testPayments,
  accounts,
  initialCustomer,
}: {
  onlineEnabled: boolean;
  testPayments: boolean;
  accounts: boolean;
  initialCustomer?: SavedDetails | null;
}) {
  const router = useRouter();
  const { pouches, setPouches, clear } = useCart();
  const canPay = onlineEnabled || testPayments;
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testOrder, setTestOrder] = useState<{ orderId: string; total: number } | null>(null);
  const [signedInAs, setSignedInAs] = useState<string | null>(initialCustomer?.email ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pinState, setPinState] = useState<"idle" | "looking" | "found" | "fail">("idle");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [stockInfo, setStockInfo] = useState<{ inStock: boolean; availablePouches: number } | null>(null);
  const pending = useRef<PendingPayment | null>(null);
  const totals = useMemo(() => computeTotals(pouches), [pouches]);

  useEffect(() => {
    fetch("/api/inventory", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { inStock: boolean; availablePouches: number } | null) => {
        if (d) setStockInfo(d);
      })
      .catch(() => undefined);
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    mode: "onTouched",
    defaultValues: {
      name: initialCustomer?.name ?? "",
      phone: initialCustomer?.phone ?? "",
      email: initialCustomer?.email ?? "",
      pincode: initialCustomer?.address?.pincode ?? "",
      house: initialCustomer?.address?.house ?? "",
      area: initialCustomer?.address?.area ?? "",
      landmark: initialCustomer?.address?.landmark ?? "",
      city: initialCustomer?.address?.city ?? "",
      state: (initialCustomer?.address?.state ?? "") as CustomerInput["state"],
    },
  });

  useEffect(() => {
    const done = () => setHydrated(true);
    if (useCart.persist.hasHydrated()) done();
    return useCart.persist.onFinishHydration(done);
  }, []);

  useEffect(() => {
    if (hydrated && totals.lines.length) {
      track("begin_checkout", { value: totals.total, items: totals.lines.map((l) => ({ item_id: l.sku, item_name: l.name, price: l.unitPrice, quantity: l.qty })) });
    }
    // Once per visit to checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Signed-in customers get their saved details filled in. If not signed in, redirect to login.
  useEffect(() => {
    if (!accounts) return;
    const ctrl = new AbortController();
    fetch("/api/account", { cache: "no-store", signal: ctrl.signal })
      .then((r) => {
        if (r.status === 401) {
          router.replace("/account?next=checkout");
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((d: { customer: SavedDetails } | null) => {
        if (!d?.customer) return;
        const c = d.customer;
        setSignedInAs(c.email);
        const saved: Record<string, string | undefined> = {
          email: c.email,
          ...(c.name ? { name: c.name } : {}),
          ...(c.phone ? { phone: c.phone } : {}),
          ...(c.address?.house ? { house: c.address.house } : {}),
          ...(c.address?.area ? { area: c.address.area } : {}),
          ...(c.address?.landmark ? { landmark: c.address.landmark } : {}),
          ...(c.address?.city ? { city: c.address.city } : {}),
          ...(c.address?.state ? { state: c.address.state } : {}),
          ...(c.address?.pincode ? { pincode: c.address.pincode } : {}),
        };
        for (const [k, v] of Object.entries(saved) as [keyof CustomerInput, string | undefined][]) {
          if (v && (!getValues(k) || String(getValues(k)).trim() === "")) {
            setValue(k, v as any, { shouldValidate: true });
          }
        }
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [accounts, getValues, setValue, router]);

  // Pincode → city/state autofill (manual entry stays possible).
  const pincode = watch("pincode");
  useEffect(() => {
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setPinState("idle");
      return;
    }
    const ctrl = new AbortController();
    setPinState("looking");
    fetch(`/api/pincode?pin=${pincode}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { city?: string; state?: string }) => {
        if (d.city) setValue("city", d.city, { shouldValidate: true });
        if (d.state && (INDIAN_STATES as readonly string[]).includes(d.state)) setValue("state", d.state as CustomerInput["state"], { shouldValidate: true });
        setPinState("found");
      })
      .catch((e) => {
        if ((e as Error)?.name !== "AbortError") setPinState("fail");
      });
    return () => ctrl.abort();
  }, [pincode, setValue]);

  const finish = (orderId: string, total: number) => {
    try {
      sessionStorage.setItem(
        "np-last-order",
        JSON.stringify({ id: orderId, total, items: totals.lines.map((l) => ({ item_id: l.sku, item_name: l.name, price: l.unitPrice, quantity: l.qty })) }),
      );
    } catch {}
    clear();
    router.replace(`/order/success?order=${encodeURIComponent(orderId)}`);
  };

  const openRazorpay = async (p: PendingPayment) => {
    const key = p.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!key) {
      throw new Error(copy.onlineUnavailable);
    }
    const Razorpay = await loadRazorpay();
    let failed = false;
    const isHttps = window.location.protocol === "https:";
    const rzp = new Razorpay({
      key,
      amount: p.amount,
      currency: "INR",
      order_id: p.razorpayOrderId,
      name: "Nectar Pure",
      description: `All-in-1 Masala - Order ${p.orderId}`,
      ...(isHttps ? { image: `${window.location.origin}/icons/icon-192.png` } : {}),
      prefill: p.prefill,
      notes: { order_id: p.orderId },
      theme: { color: "#13941B" },
      retry: { enabled: true, max_count: 3 },
      modal: {
        confirm_close: true,
        ondismiss: () => {
          setBusy(false);
          if (failed) {
            void postJson("/api/razorpay/fail", { orderId: p.orderId, razorpay_order_id: p.razorpayOrderId });
            pending.current = null;
            router.push(`/order/failed?order=${encodeURIComponent(p.orderId)}`);
          } else {
            setNotice(copy.paymentCancelled);
          }
        },
      },
      handler: async (resp: RazorpayResponse) => {
        setBusy(true);
        try {
          const v = await postJson<{ total: number }>("/api/razorpay/verify", { orderId: p.orderId, ...resp });
          pending.current = null;
          if (v.ok) {
            finish(p.orderId, v.data.total);
          } else {
            setBusy(false);
            setNotice(v.data.error || "Payment verification failed. Please try again.");
            router.push(`/order/failed?order=${encodeURIComponent(p.orderId)}&reason=verify`);
          }
        } catch {
          setBusy(false);
          setNotice("Couldn't confirm the payment. Please check your connection or contact us on WhatsApp.");
        }
      },
    });
    rzp.on("payment.failed", (resp: unknown) => {
      failed = true;
      const description = (resp as { error?: { description?: string } })?.error?.description;
      if (description) {
        setNotice(`Payment failed: ${description}`);
      }
    });
    rzp.open();
  };

  const finishTestPayment = async (paid: boolean) => {
    if (!testOrder) return;
    const { orderId } = testOrder;
    setBusy(true);
    const r = await postJson<{ total: number }>("/api/test-payment", { orderId, paid });
    if (paid && r.ok) finish(orderId, r.data.total);
    else router.push(`/order/failed?order=${encodeURIComponent(orderId)}`);
  };

  const onSubmit: SubmitHandler<CustomerInput> = async (customer) => {
    if (accounts && !signedInAs) {
      router.push("/account?next=checkout");
      return;
    }
    if (busy || !totals.lines.length || !canPay) return;
    setNotice(null);

    if (stockInfo) {
      if (!stockInfo.inStock || stockInfo.availablePouches <= 0) {
        setNotice("Sorry, All-in-1 Masala is currently sold out. Please order via WhatsApp.");
        return;
      }
      if (totals.pouches > stockInfo.availablePouches) {
        setNotice(`Only ${stockInfo.availablePouches} packs are currently available in stock. Please adjust your order quantity.`);
        return;
      }
    }

    setBusy(true);
    track("add_payment_info", { value: totals.total, payment_type: "online" });
    const body = { customer, pouches: totals.pouches, clientTotal: totals.total };

    try {
      if (testPayments) {
        const r = await postJson<{ orderId: string; total: number }>("/api/test-payment", body);
        if (!r.ok) throw new Error(r.data.error || copy.genericError);
        setBusy(false);
        setTestOrder({ orderId: r.data.orderId, total: r.data.total });
        return;
      }
      // Re-open the same Razorpay order if nothing changed since the last attempt.
      const signature = JSON.stringify(body);
      if (pending.current?.signature === signature) {
        await openRazorpay(pending.current);
        return;
      }
      const r = await postJson<{ orderId: string; razorpayOrderId: string; keyId: string; amount: number; prefill: Record<string, string> }>("/api/razorpay/order", body);
      if (!r.ok) throw new Error(r.data.error || copy.genericError);
      pending.current = { ...r.data, signature };
      await openRazorpay(pending.current);
    } catch (e) {
      setBusy(false);
      setNotice((e as Error).message || copy.genericError);
    }
  };

  const onInvalid = () => {
    // Move focus to the first invalid field so keyboard and screen-reader users land on it.
    setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(), 0);
  };

  if (!hydrated) {
    return <CheckoutSkeleton />;
  }

  if (!totals.lines.length) {
    return (
      <section className="container-x grid min-h-[70vh] place-items-center pb-16 pt-[calc(var(--header-h)+3rem)] text-center">
        <div>
          <Image src={PRODUCT.thumb} alt="" width={117} height={160} className="mx-auto" />
          <h1 className="mt-6 text-title">{copy.title}</h1>
          <p className="mt-2 text-ink/75">{copy.emptyCart}</p>
          <Link href="/#buy" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-forest px-6 font-display font-bold text-white">
            Shop All-in-1 Masala
          </Link>
        </div>
      </section>
    );
  }

  const summary = (
    <div className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5">
      <div className="flex gap-3">
        <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-leaf py-1">
          <Image src={PRODUCT.thumb} alt="" width={40} height={55} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between gap-2">
            <p className="font-display font-bold leading-tight">{PRODUCT.shortName} <span className="font-sans text-sm font-normal text-ink/70">· {totals.netWeight}</span></p>
            <p className="font-display font-bold tabular-nums">{formatINR(totals.subtotal)}</p>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <QuantityStepper
              size="sm"
              value={pouches}
              onChange={(n) => {
                setPouches(n);
                pending.current = null;
              }}
              label="Quantity (250 g packs)"
            />
            <button type="button" onClick={clear} className="min-h-11 px-2 text-sm font-semibold text-ink/65 hover:text-ink">
              Remove
            </button>
          </div>
        </div>
      </div>
      <dl className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-ink/80">
        <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatINR(totals.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{totals.deliveryFee ? formatINR(totals.deliveryFee) : "Free"}</dd></div>
        <div className="flex justify-between pt-2 font-display text-xl font-extrabold text-ink"><dt>Total (incl. of all taxes)</dt><dd className="tabular-nums">{formatINR(totals.total)}</dd></div>
      </dl>
      {totals.packsToFreeDelivery > 0 && (
        <p className="mt-3 rounded-xl bg-leaf px-3 py-2 text-sm font-medium text-forest-deep">
          Add 1 more pack for free delivery.
        </p>
      )}
      <p className="mt-4 flex items-start gap-2 text-xs text-ink/65">
        <Icon name="lock" size={16} className="mt-px shrink-0" /> {copy.secureNote}
      </p>
    </div>
  );

  return (
    <div className="bg-cream pb-20 pt-[calc(var(--header-h)+1.5rem)] md:pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x">
        <h1 className="text-title md:text-display">{copy.title}</h1>
        <p className="mt-1 text-ink/70">{copy.subtitle}</p>

        {/* Mobile: collapsible summary at the top */}
        <div className="mt-6 lg:hidden">
          <button
            type="button"
            aria-expanded={summaryOpen}
            aria-controls="mobile-summary"
            onClick={() => setSummaryOpen((v) => !v)}
            className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-white px-4 font-semibold shadow-soft ring-1 ring-ink/5"
          >
            <span className="flex items-center gap-2">
              <Icon name="cart" size={20} className="text-forest" />
              {summaryOpen ? "Hide" : "Show"} order summary
              <Icon name="chevronDown" size={18} className={`transition ${summaryOpen ? "rotate-180" : ""}`} />
            </span>
            <span className="font-display text-lg font-extrabold tabular-nums">{formatINR(totals.total)}</span>
          </button>
          <AnimatePresence initial={false}>
            {summaryOpen && (
              <m.div id="mobile-summary" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="pt-3">{summary}</div>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-12">
          <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6 lg:col-span-7" aria-describedby={notice ? "checkout-notice" : undefined}>
            {accounts && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-leaf p-4 text-sm font-medium text-forest-deep ring-1 ring-forest/20">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="user" size={18} className="shrink-0 text-forest" />
                  {signedInAs ? (
                    <span className="min-w-0 truncate">{accountCopy.checkoutSignedIn(signedInAs)}</span>
                  ) : (
                    <span>
                      Please{" "}
                      <Link href="/account?next=checkout" className="font-bold underline underline-offset-4">
                        sign in to your account
                      </Link>{" "}
                      to complete your purchase.
                    </span>
                  )}
                </div>
                {signedInAs && (
                  <Link href="/account" className="shrink-0 text-xs font-bold text-forest underline underline-offset-2">
                    Account
                  </Link>
                )}
              </div>
            )}
            <fieldset className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7">
              <legend className="sr-only">{copy.contactTitle}</legend>
              <h2 className="text-xl">{copy.contactTitle}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field id="name" label={copy.fields.name} autoComplete="name" error={errors.name?.message} className="sm:col-span-2" {...register("name")} />
                {(() => {
                  const reg = register("phone");
                  return (
                    <Field
                      id="phone"
                      label={copy.fields.phone}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="10-digit number"
                      maxLength={16}
                      error={errors.phone?.message}
                      {...reg}
                      onChange={(e) => {
                        // Allow "+91 98765-43210" while typing; the schema normalises it.
                        e.target.value = e.target.value.replace(/[^\d+\s-]/g, "");
                        return reg.onChange(e);
                      }}
                      onBlur={(e) => {
                        const n = normalisePhone(e.target.value);
                        if (/^[6-9]\d{9}$/.test(n)) e.target.value = n;
                        return reg.onBlur(e);
                      }}
                    />
                  );
                })()}
                <Field
                  id="email"
                  label={copy.fields.email}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  readOnly={Boolean(signedInAs)}
                  hint={signedInAs ? "Linked to your verified account" : undefined}
                  error={errors.email?.message}
                  {...register("email")}
                />
              </div>
            </fieldset>

            <fieldset className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7">
              <legend className="sr-only">{copy.addressTitle}</legend>
              <h2 className="text-xl">{copy.addressTitle}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(() => {
                  const reg = register("pincode");
                  return (
                    <Field
                      id="pincode"
                      label={copy.fields.pincode}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={6}
                      error={errors.pincode?.message}
                      hint={pinState === "looking" ? copy.pincodeLooking : pinState === "found" ? copy.pincodeFound : pinState === "fail" ? copy.pincodeFail : undefined}
                      {...reg}
                      onChange={(e) => {
                        e.target.value = onlyDigits(e.target.value, 6);
                        return reg.onChange(e);
                      }}
                    />
                  );
                })()}
                <div className="hidden sm:block" />
                <Field id="house" label={copy.fields.house} autoComplete="address-line1" error={errors.house?.message} {...register("house")} />
                <Field id="area" label={copy.fields.area} autoComplete="address-line2" error={errors.area?.message} {...register("area")} />
                <Field id="landmark" label={copy.fields.landmark} autoComplete="address-line3" error={errors.landmark?.message} className="sm:col-span-2" {...register("landmark")} />
                <Field id="city" label={copy.fields.city} autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
                <SelectField id="state" label={copy.fields.state} autoComplete="address-level1" options={INDIAN_STATES} error={errors.state?.message} {...register("state")} />
              </div>
            </fieldset>

            <fieldset className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5 md:p-7">
              <legend className="text-xl font-display font-extrabold">{copy.paymentTitle}</legend>
              <div className={`mt-4 rounded-2xl p-4 ring-2 ${canPay ? "bg-leaf ring-forest" : "bg-white ring-ink/10"}`}>
                <p className="flex items-center gap-2 font-display font-bold"><Icon name="lock" size={18} className="text-forest" /> {copy.online}</p>
                <p className="mt-0.5 text-sm text-ink/70">
                  {testPayments ? "Test mode: Razorpay isn't connected yet, so no real money is taken." : onlineEnabled ? copy.onlineHint : copy.onlineUnavailable}
                </p>
              </div>
            </fieldset>

            <div aria-live="assertive">
              {notice && (
                <p id="checkout-notice" role="alert" className="flex items-start gap-2 rounded-2xl bg-white p-4 font-medium text-purity-red ring-1 ring-purity-red/30">
                  <Icon name="alert" className="mt-0.5 shrink-0" /> {notice}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || !canPay}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-pure-green px-6 font-display text-[1.1875rem] font-bold text-white shadow-glow transition hover:bg-forest active:scale-[0.98] disabled:opacity-70"
            >
              {busy ? (
                <>
                  <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> {copy.processing}
                </>
              ) : !signedInAs && accounts ? (
                <>
                  <Icon name="user" size={20} /> Sign in to place order
                </>
              ) : (
                <>
                  <Icon name="lock" size={20} /> {copy.placeOrder(formatINR(totals.total))}
                </>
              )}
            </button>
            <p className="text-center text-xs text-ink/65">
              {copy.agree} <Link href="/terms" className="underline underline-offset-2">{copy.terms}</Link> {copy.and} <Link href="/privacy-policy" className="underline underline-offset-2">{copy.privacy}</Link>.
            </p>
            <p className="text-center text-sm text-ink/65">
              Prefer chatting?{" "}
              <a
                href={whatsappLink(`Hi Nectar Pure! I'd like to order All-in-1 Masala — ${totals.netWeight} (${pouches} × 250 g). Name: ${getValues("name") || ""}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-forest underline underline-offset-4"
                onClick={() => track("whatsapp_click", { location: "checkout" })}
              >
                Order on WhatsApp
              </a>
            </p>
          </form>

          <aside className="hidden lg:col-span-5 lg:block" aria-label={copy.summaryTitle}>
            <div className="sticky top-[calc(var(--header-h)+1.5rem)]">
              <h2 className="mb-3 text-xl">{copy.summaryTitle}</h2>
              {summary}
            </div>
          </aside>
        </div>
      </div>
      {TestPaymentDialog && testOrder && (
        <TestPaymentDialog
          orderId={testOrder.orderId}
          total={testOrder.total}
          busy={busy}
          onResult={finishTestPayment}
          onCancel={() => {
            setTestOrder(null);
            setNotice(copy.paymentCancelled);
          }}
        />
      )}
    </div>
  );
}
