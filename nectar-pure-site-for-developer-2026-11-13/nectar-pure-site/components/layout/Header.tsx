"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { SmartLink } from "@/components/ui/SmartLink";
import { useCart } from "@/lib/cart-store";
import { nav } from "@/content/site-copy";

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = useCart((s) => s.pouches);
  const pulse = useCart((s) => s.pulse);
  const setOpen = useCart((s) => s.setOpen);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const overHero = isHome && !scrolled && !menu;
  const tone = overHero ? "text-white" : "text-ink";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,color] duration-500 ease-out-soft ${
        overHero
          ? "bg-transparent"
          : "bg-cream/85 shadow-[0_1px_0_rgb(17_17_17/0.06)] backdrop-blur-xl backdrop-saturate-150"
      }`}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <a href="#main" className="sr-only-focusable absolute left-4 top-3 z-50 rounded-full bg-white px-4 py-2 font-bold text-forest">
        {nav.skip}
      </a>
      <div className={`container-x flex h-[var(--header-h)] items-center justify-between gap-4 ${tone}`}>
        <SmartLink href="/" aria-label="Nectar Pure home" className="w-28 shrink-0 md:w-36">
          <Logo onDark={overHero} priority />
        </SmartLink>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.links.map((l) => (
              <li key={l.href}>
                <SmartLink
                  href={l.href}
                  className={`rounded-full px-4 py-2 font-display text-[0.95rem] font-semibold transition-colors ${
                    overHero ? "hover:bg-white/10" : "hover:bg-leaf"
                  }`}
                >
                  {l.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <SmartLink
            href="/#buy"
            className="hidden min-h-11 items-center rounded-full bg-pure-green px-5 font-display text-[1.1875rem] font-bold text-white shadow-glow transition hover:bg-forest md:inline-flex"
          >
            {nav.buy}
          </SmartLink>
          <SmartLink
            href="/account"
            aria-label={nav.accountLabel}
            className={`grid size-11 place-items-center rounded-full transition ${overHero ? "hover:bg-white/10" : "hover:bg-leaf"}`}
          >
            <Icon name="user" size={24} />
          </SmartLink>
          <button
            id="cart-button"
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`${nav.cartLabel}${count ? `, ${count} item${count > 1 ? "s" : ""}` : ""}`}
            className={`relative grid size-11 place-items-center rounded-full transition ${overHero ? "hover:bg-white/10" : "hover:bg-leaf"}`}
          >
            <Icon name="cart" size={24} />
            {count > 0 && (
              <m.span
                key={pulse}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 14 }}
                className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-purity-red px-1 text-[0.7rem] font-bold leading-5 text-white"
              >
                {count}
              </m.span>
            )}
          </button>
          <button
            ref={menuBtn}
            type="button"
            className={`grid size-11 place-items-center rounded-full lg:hidden ${overHero ? "hover:bg-white/10" : "hover:bg-leaf"}`}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu((v) => !v)}
          >
            <Icon name={menu ? "close" : "menu"} size={24} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <m.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-ink/5 bg-cream lg:hidden"
          >
            <ul className="container-x flex flex-col py-3">
              {nav.links.map((l, i) => (
                <m.li key={l.href} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i + 0.08 }}>
                  <SmartLink
                    href={l.href}
                    onClick={() => setMenu(false)}
                    className="flex min-h-12 items-center justify-between border-b border-ink/5 font-display text-lg font-semibold text-ink"
                  >
                    {l.label}
                    <Icon name="arrowRight" size={18} className="text-forest" />
                  </SmartLink>
                </m.li>
              ))}
              <li className="pt-4">
                <SmartLink
                  href="/#buy"
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 w-full items-center justify-center rounded-full bg-pure-green font-display text-[1.1875rem] font-bold text-white"
                >
                  {nav.buy}
                </SmartLink>
              </li>
            </ul>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
