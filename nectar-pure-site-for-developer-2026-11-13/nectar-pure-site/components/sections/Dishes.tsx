"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { smooth } from "@/lib/scroll";
import { Eyebrow } from "@/components/ui/Badge";
import { dishes } from "@/content/site-copy";

const COUNT = dishes.items.length;
/** Scroll distance per dish, as a share of the screen height. */
const STEP = 0.72;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export function Dishes() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  // Without the scroll animation (reduced motion) the row is a plain swipe list.
  const jump = useRef((i: number) => {
    root.current
      ?.querySelectorAll("[data-dish]")
      [i]?.scrollIntoView({ inline: "center", block: "nearest" });
    setActive(i);
  });

  useLazyGSAP(
    ({ gsap }) => {
      const el = root.current!;
      const cards = gsap.utils.toArray<HTMLElement>("[data-dish]", el);
      const bowls = gsap.utils.toArray<HTMLElement>("[data-bowl]", el);
      const shades = gsap.utils.toArray<HTMLElement>("[data-shade]", el);
      const mm = gsap.matchMedia();

      // Scrolling drives the carousel: cards slide across, and each bowl turns into place.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const fallback = jump.current;
        el.dataset.carousel = "on";
        const state = { p: 0 };
        let shown = 0;

        const layout = () => {
          const whole = Math.min(COUNT - 1, Math.floor(state.p));
          // Each dish holds still for a moment before the next slides in.
          const q = whole + smoothstep(clamp01((state.p - whole - 0.18) / 0.64));
          const w = cards[0].offsetWidth;
          const near = window.innerWidth < 1024 ? 0.98 : 1.04;
          cards.forEach((card, i) => {
            const d = i - q;
            const a = Math.abs(d);
            const first = Math.min(a, 1);
            const second = Math.max(0, a - 1);
            const x = Math.sign(d) * w * (near * first + 0.74 * second);
            const scale = 1 - 0.18 * first - 0.12 * Math.min(second, 1.5);
            card.style.transform = `perspective(1500px) translate3d(${x}px, ${a * 12}px, 0) rotateY(${-Math.max(-1, Math.min(1, d)) * 12}deg) scale(${scale})`;
            card.style.zIndex = String(100 - Math.round(a * 10));
            card.style.opacity = String(clamp01(3.1 - a));
            shades[i].style.opacity = String(first * 0.42);
            bowls[i].style.transform = `rotate(${d * -48}deg) scale(${1 + (1 - first) * 0.07})`;
          });
          const now = Math.round(q);
          if (now !== shown) {
            shown = now;
            setActive(now);
          }
        };

        const tween = gsap.to(state, {
          p: COUNT - 1,
          ease: "none",
          onUpdate: layout,
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${(COUNT - 1) * window.innerHeight * STEP}`,
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        layout();
        window.addEventListener("resize", layout);

        jump.current = (i: number) => {
          const st = tween.scrollTrigger;
          if (!st) return;
          const y = st.start + (st.end - st.start) * (i / (COUNT - 1));
          if (smooth.lenis) smooth.lenis.scrollTo(y, { duration: 1.1 });
          else window.scrollTo({ top: y, behavior: "smooth" });
        };

        return () => {
          window.removeEventListener("resize", layout);
          jump.current = fallback;
          delete el.dataset.carousel;
          [...cards, ...bowls, ...shades].forEach((n) => n.removeAttribute("style"));
        };
      });
    },
    root,
  );

  return (
    <section ref={root} id="dishes" aria-labelledby="dishes-title" className="dish-section relative isolate flex min-h-[100svh] flex-col justify-center gap-5 overflow-hidden bg-cream pb-5 pt-[calc(var(--header-h)+0.75rem)] md:gap-7">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: "url(/dishes/bowls/contours.webp)" }} />

      <div className="container-x text-center">
        <Eyebrow className="text-forest">{dishes.eyebrow}</Eyebrow>
        <h2 id="dishes-title" data-split className="mx-auto mt-3 max-w-5xl text-title text-ink md:text-[clamp(2rem,1rem+2.6vw,3.5rem)] md:leading-[1.08]">{dishes.title}</h2>
        <p data-reveal className="mx-auto mt-2 max-w-xl text-ink/75 md:text-lead">{dishes.intro}</p>
      </div>

      <ul className="dish-track no-scrollbar" aria-label="Dishes you can make with All-in-1 Masala">
        {dishes.items.map((d, i) => (
          <li key={d.slug} data-dish className="dish-card" aria-current={i === active ? "true" : undefined}>
            <article className="dish-face">
              <h3 className="dish-title">{d.name}</h3>
              <div data-shade aria-hidden="true" className="absolute inset-0 rounded-[inherit] bg-ink opacity-0" />
            </article>
            <div data-bowl className="dish-bowl">
              <Image src={d.image} alt={`${d.name} in a black bowl, seen from above`} width={900} height={900} sizes="(min-width: 1024px) 26rem, 66vw" className="h-auto w-full" />
            </div>
          </li>
        ))}
      </ul>

      <div className="container-x flex flex-col items-center gap-2.5">
        <div className="flex items-center gap-3">
          <button type="button" className="dish-arrow" aria-label="Previous dish" disabled={active === 0} onClick={() => jump.current(active - 1)}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div className="flex items-center">
            {dishes.items.map((d, i) => (
              <button
                key={d.slug}
                type="button"
                className="group grid size-6 place-items-center"
                aria-label={`Show ${d.name}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => jump.current(i)}
              >
                <span className={`block rounded-full transition-all duration-300 ${i === active ? "h-2.5 w-2.5 bg-forest" : "h-2 w-2 bg-forest/30 group-hover:bg-forest/60"}`} />
              </button>
            ))}
          </div>
          <button type="button" className="dish-arrow" aria-label="Next dish" disabled={active === COUNT - 1} onClick={() => jump.current(active + 1)}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <p className="text-sm text-ink/70">{dishes.usageHint}</p>
      </div>
    </section>
  );
}
