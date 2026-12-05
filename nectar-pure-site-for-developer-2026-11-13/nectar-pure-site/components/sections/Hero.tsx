"use client";
import { useRef, type CSSProperties } from "react";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { scrollToId } from "@/lib/scroll";
import { anchorState } from "@/lib/pouch-store";
import { PouchAnchor } from "@/components/three/PouchAnchor";
import { Button } from "@/components/ui/Button";
import { hero, company } from "@/content/site-copy";
import { DEFAULT_PACK, formatINR, getPack, PACKS } from "@/lib/products";
import type { PublicInventoryState } from "@/lib/inventory";

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

export function Hero({ inventory }: { inventory?: PublicInventoryState }) {
  const root = useRef<HTMLElement>(null);
  const firstAvailablePackId = PACKS.find((p) => !inventory?.disabledPackIds?.includes(p.id))?.id ?? DEFAULT_PACK;
  const price = getPack(firstAvailablePackId)?.price ?? getPack(DEFAULT_PACK)!.price;

  // The intro is CSS (see .hero-in / .hero-line); GSAP only adds the scroll-away effect.
  useLazyGSAP(
    ({ gsap }) => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const st = anchorState("hero");
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 } })
          .to("[data-hero-copy]", { yPercent: -18, autoAlpha: 0.2, ease: "none" }, 0)
          .to(st, { rotY: 0.9, rotX: 0.15, ease: "none" }, 0);
        return () => Object.assign(st, { rotY: -0.3, rotX: 0 });
      });
    },
    root,
  );

  return (
    <section ref={root} id="top" aria-labelledby="hero-title" className="surface-forest grain relative flex min-h-[100svh] items-center overflow-hidden pb-24 pt-[calc(var(--header-h)+1.5rem)] md:pb-16">
      {/* Decorative oval from the logo and a soft glow behind the pouch. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[58%] h-[70vmin] w-[min(110vmin,140vw)] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-white/10 md:left-[68%] md:top-1/2" />
        <div className="glow-green absolute left-1/2 top-[58%] size-[120vmin] -translate-x-1/2 -translate-y-1/2 md:left-[68%] md:top-1/2" />
      </div>

      <div className="container-x grid items-center gap-6 md:grid-cols-12 md:gap-8">
        <div data-hero-copy className="relative z-10 text-center md:col-span-6 md:text-left">
          <p className="hero-in oval-label text-leaf" style={delay(0)}>
            <span className="veg-mark" aria-hidden="true" /> {hero.eyebrow}
          </p>
          <h1 id="hero-title" className="mt-5 text-hero text-white">
            <span className="hero-line" style={delay(0)}><span>{hero.headline[0]}</span></span>
            <span className="hero-line text-leaf" style={delay(1)}><span>{hero.headline[1]}</span></span>
          </h1>
          {/* Two deliberate lines, so the sentence never breaks with a stray word on its own. */}
          <p className="hero-in mt-5 text-lead text-white/90" style={delay(1)}>
            <span className="block">{hero.subline[0]}</span>
            <span className="block">{hero.subline[1]}</span>
          </p>
          <p className="hero-in mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 md:justify-start" style={delay(2)}>
            <span className="rounded-full bg-white px-3.5 py-1 font-script text-xl leading-7 text-purity-red">{company.tagline}</span>
            <span lang="hi" className="rounded-full px-3.5 py-1 font-hindi text-xl font-bold leading-7 text-white ring-1 ring-white/35">{company.taglineHindi}</span>
          </p>
        </div>

        <div className="relative md:col-span-6 md:row-span-2">
          <PouchAnchor
            id="hero"
            initial={{ idle: 1, particles: 0.6, rotY: -0.3 }}
            priority
            alt={hero.posterAlt}
            sizes="(min-width: 768px) 34vw, 58vw"
            className="mx-auto w-[min(58vw,300px)] md:w-[min(34vw,440px)]"
          />
        </div>

        <div className="hero-in relative z-10 flex flex-col gap-3 sm:flex-row sm:justify-center md:col-span-6 md:justify-start" style={delay(3)}>
          <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => scrollToId("buy")}>
            {hero.primaryCta} – {formatINR(price)}
          </Button>
          <Button variant="ghost" size="lg" className="w-full sm:w-auto" onClick={() => scrollToId("inside")}>
            {hero.secondaryCta}
          </Button>
        </div>
      </div>
    </section>
  );
}
