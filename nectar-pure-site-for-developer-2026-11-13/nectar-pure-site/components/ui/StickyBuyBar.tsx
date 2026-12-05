"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { DEFAULT_PACK, formatINR, getPack, PACKS, PRODUCT } from "@/lib/products";
import type { PublicInventoryState } from "@/lib/inventory";
import { scrollToId } from "@/lib/scroll";
import { stickyBar } from "@/content/site-copy";

/** Mobile-only buy bar: appears after the hero, hides over the buy section and footer. */
export function StickyBuyBar({ inventory }: { inventory?: PublicInventoryState }) {
  const [show, setShow] = useState(false);
  const firstAvailablePackId = PACKS.find((p) => !inventory?.disabledPackIds?.includes(p.id))?.id ?? DEFAULT_PACK;
  const pack = getPack(firstAvailablePackId) ?? getPack(DEFAULT_PACK)!;

  useEffect(() => {
    const buy = document.getElementById("buy");
    const foot = document.querySelector("footer");
    let inBuy = false, inFoot = false, pastHero = false;
    const update = () => setShow(pastHero && !inBuy && !inFoot);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === buy) inBuy = e.isIntersecting;
        if (e.target === foot) inFoot = e.isIntersecting;
      }
      update();
    });
    if (buy) io.observe(buy);
    if (foot) io.observe(foot);
    const onScroll = () => {
      pastHero = window.scrollY > window.innerHeight * 0.75;
      update();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <m.div
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "110%" }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 md:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-3 flex items-center gap-3 rounded-full bg-forest-deep/95 p-2 pl-3 text-white shadow-lift ring-1 ring-white/10 backdrop-blur-lg">
            <Image src={PRODUCT.thumb} alt="" width={26} height={36} className="h-auto w-auto" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate font-display text-sm font-bold">{PRODUCT.shortName}</p>
              <p className="text-sm text-leaf">
                {pack.netWeight} · <span className="font-bold text-white tabular-nums">{formatINR(pack.price)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollToId("buy")}
              className="min-h-11 rounded-full bg-pure-green px-5 font-display text-[1.1875rem] font-bold text-white active:scale-95"
            >
              {stickyBar.cta}
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
