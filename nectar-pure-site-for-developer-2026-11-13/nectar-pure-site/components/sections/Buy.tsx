"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import { ProductGallery } from "./ProductGallery";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon, type IconName } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/site";
import { PACKS, PRODUCT, computeTotals, formatINR, netWeightLabel } from "@/lib/products";
import type { PublicInventoryState } from "@/lib/inventory";
import { buy, company, product } from "@/content/site-copy";

export function Buy({ initialInventory }: { initialInventory?: PublicInventoryState }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const [added, setAdded] = useState(false);
  const [stockInfo, setStockInfo] = useState<PublicInventoryState | null>(initialInventory ?? null);

  useEffect(() => {
    fetch("/api/inventory", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PublicInventoryState | null) => {
        if (d) setStockInfo(d);
      })
      .catch(() => undefined);
  }, []);

  const isSoldOut = stockInfo ? !stockInfo.inStock || stockInfo.availablePouches < 1 : false;
  const isLowStock = !isSoldOut && (stockInfo?.isLowStock ?? false);

  // Filter out any packs that are disabled in the admin panel or exceed current master stock
  const availablePacks = PACKS.filter((p) => {
    if (!stockInfo) return true;
    const isPackInStock = stockInfo.packs[p.id]?.inStock ?? true;
    const isManuallyDisabled = stockInfo.disabledPackIds?.includes(p.id);
    return isPackInStock && !isManuallyDisabled && stockInfo.availablePouches >= p.packs;
  });

  const firstAvailablePack = availablePacks[0] ?? PACKS[0];
  const [pouches, setPouches] = useState(firstAvailablePack.packs);

  // If master stock is less than currently selected pouches, clamp to available stock
  useEffect(() => {
    if (stockInfo && stockInfo.availablePouches > 0 && pouches > stockInfo.availablePouches) {
      setPouches(Math.min(4, stockInfo.availablePouches));
    }
  }, [stockInfo, pouches]);

  const activePack = availablePacks.find((p) => p.packs === pouches) ?? firstAvailablePack;
  const disabledPackIds = stockInfo?.disabledPackIds ?? [];
  const totals = computeTotals(pouches, disabledPackIds);
  const c = buy.compliance;

  const item = { item_id: "NP-AIO", item_name: PRODUCT.name, item_variant: totals.netWeight, price: totals.subtotal, quantity: 1 };

  useEffect(() => {
    const el = document.getElementById("buy");
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          track("view_item", { value: totals.subtotal, items: [item] });
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
    // Fire once per page view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addToCart = (quiet: boolean) => {
    add(pouches, quiet ? null : document.getElementById("add-to-cart")?.getBoundingClientRect());
    track("add_to_cart", { value: totals.subtotal, items: [item] });
    if (quiet) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <section id="buy" aria-labelledby="buy-title" className="section-pad relative overflow-hidden bg-cream">
      <div className="container-x grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        {/* Product catalog: stays in view on wide screens while the options scroll past. */}
        <div className="relative lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:col-span-5 lg:self-start">
          <ProductGallery />
        </div>

        <div className="lg:col-span-7">
          <Eyebrow className="text-forest">{buy.eyebrow}</Eyebrow>
          <h2 id="buy-title" data-split className="mt-4 text-display text-ink">{buy.title}</h2>
          <p className="mt-3 flex items-center gap-2 font-display text-lg font-bold text-forest">
            <span className="veg-mark" aria-hidden="true" /> {PRODUCT.name}
          </p>

          {/* Price: deep brand green reads as trust and natural quality; red reads as a clearance sale. */}
          <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.p
                key={totals.subtotal}
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -14, opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-5xl font-extrabold tabular-nums text-forest"
                aria-live="polite"
              >
                {formatINR(totals.subtotal)}
              </m.p>
            </AnimatePresence>
            {totals.saving > 0 && (
              <p className="pb-1.5 text-ink/70">
                {c.mrpLabel}: <s className="tabular-nums">{formatINR(totals.mrp)}</s>
                <span className="ml-2 rounded-md bg-leaf px-1.5 py-0.5 text-sm font-bold text-forest-deep">Save {formatINR(totals.saving)}</span>
              </p>
            )}
          </div>
          <p className="mt-1 text-sm text-ink/70">
            {totals.saving > 0 ? buy.sellingPrice : c.mrpLabel} · {formatINR(totals.per100g).replace(/\.00$/, "")}/100 g approx.
          </p>

          {/* Stock Badges */}
          {isSoldOut || availablePacks.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-purity-red/10 p-3.5 text-sm font-semibold text-purity-red ring-1 ring-purity-red/30">
              ⚠️ Currently Sold Out — Our small-batch production is underway. You can register on WhatsApp below to be notified first when restocked.
            </div>
          ) : isLowStock ? (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300">
              ⚡ Limited Stock: Only {stockInfo?.availablePouches} {stockInfo?.availablePouches === 1 ? "pack" : "packs"} left in the warehouse!
            </div>
          ) : null}

          {/* Pack size - only render enabled/available packs */}
          {availablePacks.length > 0 ? (
            <fieldset className="mt-8">
              <legend className="font-display text-sm font-bold uppercase tracking-[0.12em] text-ink/70">{buy.packLabel}</legend>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {availablePacks.map((p) => {
                  const active = p.packs === pouches;
                  return (
                    <label
                      key={p.id}
                      className={`relative flex min-h-16 cursor-pointer flex-col justify-center rounded-2xl px-4 py-3 ring-2 transition-all duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pure-green ${
                        active
                          ? "bg-forest text-white ring-forest shadow-soft"
                          : "bg-white text-ink ring-ink/10 hover:ring-forest/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pack"
                        value={p.id}
                        checked={active}
                        onChange={() => {
                          setPouches(p.packs);
                          track("select_pack_size", { pack: p.netWeight, value: p.price });
                        }}
                        className="sr-only"
                      />
                      <span className="font-display text-lg font-bold">{p.label}</span>
                      <span className={`text-sm tabular-nums ${active ? "text-leaf" : "text-ink/70"}`}>{formatINR(p.price)}</span>
                      {p.packs > 1 && (
                        <span className={`absolute right-3 top-3 rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ${active ? "bg-white text-forest" : "bg-leaf text-forest"}`}>
                          Value
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-900 ring-1 ring-amber-300">
              No pack sizes are currently available for online orders. Please check back soon or order via WhatsApp.
            </div>
          )}

          {/* Quantity + delivery */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-sm font-bold uppercase tracking-[0.12em] text-ink/70">{buy.qtyLabel}</span>
              <QuantityStepper
                value={pouches}
                step={1}
                min={1}
                max={stockInfo ? Math.min(4, stockInfo.availablePouches) : 4}
                onChange={(n) => {
                  const maxAllowed = stockInfo ? Math.min(4, stockInfo.availablePouches) : 4;
                  setPouches(Math.min(maxAllowed, Math.max(1, n)));
                }}
                label={buy.qtyLabel}
              />
            </div>
            <p className="text-sm font-semibold text-ink/80" aria-live="polite">
              {totals.lines.length > 0 ? buy.youAreBuying(totals.netWeight, pouches) : "Select an available pack"}
            </p>
          </div>

          <div className={`mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl p-3 text-sm ${totals.deliveryFee ? "bg-white ring-1 ring-ink/10" : "bg-leaf"}`} aria-live="polite">
            <p className="flex items-center gap-2 font-semibold text-forest-deep">
              <Icon name={totals.deliveryFee ? "truck" : "check"} size={20} className="text-forest" />
              {totals.deliveryFee ? buy.deliveryCharge(formatINR(totals.deliveryFee)) : buy.freeDelivery}
            </p>
            {totals.deliveryFee > 0 && availablePacks.length > 0 && (
              <button type="button" onClick={() => setPouches(pouches + 1)} className="min-h-11 font-semibold text-forest underline underline-offset-4">
                {buy.addOneMore}
              </button>
            )}
          </div>

          {/* Actions */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              variant={availablePacks.length === 0 || isSoldOut ? "ghost" : "primary"}
              size="lg"
              disabled={availablePacks.length === 0 || isSoldOut}
              className="w-full disabled:opacity-50"
              onClick={() => {
                if (availablePacks.length === 0 || isSoldOut) return;
                addToCart(true);
                router.push("/checkout");
              }}
            >
              {availablePacks.length === 0 || isSoldOut ? "Sold Out" : `${buy.buyNow} · ${formatINR(totals.total)}`}
            </Button>
            <Button
              id="add-to-cart"
              variant="forest"
              size="lg"
              disabled={availablePacks.length === 0 || isSoldOut}
              className="w-full disabled:opacity-50"
              onClick={() => {
                if (availablePacks.length === 0 || isSoldOut) return;
                addToCart(false);
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={added ? "added" : "add"}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -10, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="inline-flex items-center gap-2"
                >
                  {added ? <><Icon name="check" /> Added</> : <><Icon name="cart" /> {availablePacks.length === 0 || isSoldOut ? "Out of Stock" : buy.addToCart}</>}
                </m.span>
              </AnimatePresence>
            </Button>
            <ButtonLink
              href={whatsappLink(
                availablePacks.length === 0 || isSoldOut
                  ? `Hi Nectar Pure! Please notify me when All-in-1 Masala (${totals.netWeight}) is restocked.`
                  : buy.whatsappMessage(totals.netWeight, pouches)
              )}
              external
              variant="whatsapp"
              size="lg"
              className="w-full sm:col-span-2"
              onClick={() => track("whatsapp_click", { location: "buy", weight: totals.netWeight })}
            >
              <Icon name="whatsapp" /> {availablePacks.length === 0 || isSoldOut ? "Notify me on WhatsApp when restocked" : buy.whatsapp}
            </ButtonLink>
          </div>
          {added && (
            <p className="sr-only" role="status">{`${buy.addToCart}: ${totals.netWeight}`}</p>
          )}
          <button type="button" onClick={() => setOpen(true)} className="mt-3 min-h-11 text-sm font-semibold text-forest underline underline-offset-4">
            View cart
          </button>

          {/* Trust row */}
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {buy.trust.map((t) => (
              <li key={t.label} className="flex items-start gap-2 rounded-2xl bg-white p-3 text-sm text-ink/80 ring-1 ring-ink/5">
                <Icon name={t.icon as IconName} size={20} className="mt-0.5 shrink-0 text-forest" />
                <span>{t.label}</span>
              </li>
            ))}
          </ul>

          {/* Details the law requires for packaged food sold online */}
          <details className="group mt-6 rounded-2xl bg-white ring-1 ring-ink/5">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 font-display font-bold text-ink">
              Product information
              <Icon name="chevronDown" className="transition group-open:rotate-180" />
            </summary>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-5 pb-5 text-sm sm:grid-cols-2">
              <div><dt className="font-semibold text-ink">{c.netWeightLabel}</dt><dd className="text-ink/75">{netWeightLabel(pouches)}</dd></div>
              <div><dt className="font-semibold text-ink">{c.mrpLabel}</dt><dd className="text-ink/75 tabular-nums">{formatINR(totals.mrp)}</dd></div>
              <div><dt className="font-semibold text-ink">{c.unitPriceLabel}</dt><dd className="text-ink/75 tabular-nums">₹{totals.per100g.toFixed(2)} per 100 g</dd></div>
              <div><dt className="font-semibold text-ink">{c.bestBeforeLabel}</dt><dd className="text-ink/75">{c.bestBefore}</dd></div>
              <div>
                <dt className="font-semibold text-ink">{c.manufacturedBy}</dt>
                <dd className="text-ink/75">{company.manufacturer.name}<br />{c.fssaiLabel} <span className="tabular-nums">{company.manufacturer.fssai}</span></dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">{c.marketedBy}</dt>
                <dd className="text-ink/75">{company.marketer.name}, {company.address}<br />{c.fssaiLabel} <span className="tabular-nums">{company.marketer.fssai}</span></dd>
              </div>
              <div><dt className="font-semibold text-ink">{c.gstinLabel}</dt><dd className="text-ink/75 tabular-nums">{company.gstin}</dd></div>
              <div><dt className="font-semibold text-ink">{c.originLabel}</dt><dd className="text-ink/75">{c.origin}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-ink">{c.careLabel}</dt><dd className="break-words text-ink/75">{company.email} · WhatsApp {company.whatsapp}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-ink">Ingredients</dt><dd className="text-ink/75">{product.ingredients}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-ink">Storage</dt><dd className="text-ink/75">{product.storage}</dd></div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-ink">{c.nutritionTitle}</dt>
                <dd>
                  <table className="mt-2 w-full max-w-sm text-left text-ink/80">
                    <tbody>
                      {product.nutrition.map(([k, v]) => (
                        <tr key={k} className="border-b border-ink/5 last:border-0">
                          <th scope="row" className="py-1 font-normal">{k}</th>
                          <td className="py-1 text-right tabular-nums">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </dd>
              </div>
            </dl>
          </details>
        </div>
      </div>
    </section>
  );
}
