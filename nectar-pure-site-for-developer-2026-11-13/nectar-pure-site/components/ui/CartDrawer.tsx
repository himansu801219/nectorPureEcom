"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { useCart } from "@/lib/cart-store";
import { computeTotals, formatINR, PRODUCT, SHIPPING } from "@/lib/products";
import { lockScroll } from "@/lib/scroll";
import { cart as copy } from "@/content/site-copy";
import { Icon } from "./Icon";
import { QuantityStepper } from "./QuantityStepper";
import { Button } from "./Button";

export function CartDrawer() {
  const { open, setOpen, pouches, setPouches, clear } = useCart();
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const totals = computeTotals(pouches);
  const progress = Math.min(1, pouches / SHIPPING.freeFromPouches);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    lockScroll(true);
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("button, a")?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && panel.current) {
        // Keep keyboard focus inside the drawer while it is open.
        const f = panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <m.div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <m.div
            ref={panel}
            data-lenis-prevent
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.9 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream shadow-lift"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex items-center justify-between border-b border-ink/5 px-5 py-4">
              <h2 id="cart-title" className="text-2xl">{copy.title}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close cart" className="grid size-11 place-items-center rounded-full hover:bg-leaf">
                <Icon name="close" />
              </button>
            </div>

            {pouches === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
                <Image src={PRODUCT.thumb} alt="" width={117} height={160} className="opacity-90" />
                <p className="text-lg text-ink/75">{copy.empty}</p>
                <Button
                  variant="forest"
                  onClick={() => {
                    setOpen(false);
                    router.push("/#buy");
                  }}
                >
                  {copy.emptyCta}
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-ink/5 px-5 py-4">
                  <p className="text-sm font-semibold text-forest" aria-live="polite">
                    {totals.packsToFreeDelivery > 0 ? copy.freeDeliveryNudge : copy.freeDeliveryUnlocked}
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-leaf" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Progress to free delivery">
                    <m.div className="h-full origin-left rounded-full bg-pure-green" initial={false} animate={{ scaleX: progress }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                  <div className="flex gap-4 rounded-[var(--radius-card)] bg-white p-3 shadow-soft">
                    <div className="grid w-16 shrink-0 place-items-center rounded-xl bg-leaf">
                      <Image src={PRODUCT.thumb} alt="" width={47} height={64} className="h-auto w-auto" />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display font-bold leading-tight">{PRODUCT.shortName}</p>
                          <p className="text-sm text-ink/70">{totals.netWeight}</p>
                        </div>
                        <p className="font-display font-bold tabular-nums">{formatINR(totals.subtotal)}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <QuantityStepper size="sm" value={pouches} onChange={setPouches} label={copy.packsLabel} />
                        <button
                          type="button"
                          onClick={clear}
                          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink/70 hover:text-ink"
                        >
                          <Icon name="trash" size={18} /> {copy.remove}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-ink/5 bg-white px-5 py-5">
                  <div className="flex justify-between text-ink/80"><span>{copy.subtotal}</span><span className="tabular-nums">{formatINR(totals.subtotal)}</span></div>
                  <div className="flex justify-between text-ink/80">
                    <span>{copy.delivery}</span>
                    <span className="tabular-nums">{totals.deliveryFee === 0 ? copy.free : formatINR(totals.deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between pt-1 font-display text-xl font-extrabold"><span>{copy.total}</span><span className="tabular-nums">{formatINR(totals.total)}</span></div>
                  <Button
                    variant="primary"
                    size="lg"
                    className="mt-2 w-full"
                    onClick={() => {
                      setOpen(false);
                      router.push("/checkout");
                    }}
                  >
                    {copy.checkout} · {formatINR(totals.total)}
                  </Button>
                </div>
              </>
            )}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
