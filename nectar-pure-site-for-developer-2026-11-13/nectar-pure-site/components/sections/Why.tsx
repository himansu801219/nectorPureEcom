"use client";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import dynamic from "next/dynamic";
import { Eyebrow } from "@/components/ui/Badge";
import { why } from "@/content/site-copy";
import { isFinePointer, prefersReducedMotion } from "@/lib/capabilities";

// Decorative and far down the page, so they load after first paint.
const WhyScene = dynamic(() => import("./WhyScenes").then((m) => m.WhyScene), { ssr: false });

function TiltCard({ scene, title, body, alt }: { scene: string; title: string; body: string; alt: string }) {
  const ref = useRef<HTMLLIElement>(null);
  const move = (e: ReactPointerEvent<HTMLLIElement>) => {
    const el = ref.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateY(-6px)`;
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <li
      ref={ref}
      data-reveal
      onPointerMove={move}
      onPointerLeave={leave}
      className="w-[82vw] max-w-[320px] shrink-0 snap-center overflow-hidden rounded-[var(--radius-card)] bg-white/[0.06] ring-1 ring-white/12 transition-[transform,background-color] duration-500 ease-out-soft will-change-transform hover:bg-white/[0.1] sm:w-auto sm:max-w-none sm:shrink"
    >
      <div className="aspect-[320/170] overflow-hidden bg-leaf">
        <WhyScene scene={scene} label={alt} />
      </div>
      <div className="p-5 md:p-6">
        <h3 className="text-xl text-white md:text-2xl">{title}</h3>
        <p className="mt-2 text-white/80">{body}</p>
      </div>
    </li>
  );
}

export function Why() {
  const listRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const cardWidth = card ? card.offsetWidth + 16 : 300;
    const idx = Math.round(el.scrollLeft / cardWidth);
    if (idx !== activeIndex && idx >= 0 && idx < why.cards.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToCard = (i: number) => {
    const el = listRef.current;
    if (!el) return;
    const card = el.children[i] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setActiveIndex(i);
    }
  };

  return (
    <section id="why" aria-labelledby="why-title" className="surface-forest grain section-pad relative overflow-hidden">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <Eyebrow className="text-leaf">{why.eyebrow}</Eyebrow>
            <h2 id="why-title" data-split className="mt-4 text-display text-white">{why.title}</h2>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-leaf/80 sm:hidden">
            Swipe to explore ({activeIndex + 1}/{why.cards.length})
          </p>
        </div>

        {/* Horizontal carousel on mobile, multi-column grid on desktop */}
        <ul
          ref={listRef}
          onScroll={onScroll}
          className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-1 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 sm:pt-0 lg:grid-cols-3 lg:gap-6"
        >
          {why.cards.map((c) => (
            <TiltCard key={c.title} {...c} />
          ))}
        </ul>

        {/* Mobile horizontal dot indicator */}
        <div className="mt-3 flex items-center justify-center gap-1.5 sm:hidden">
          {why.cards.map((c, i) => (
            <button
              key={c.title}
              type="button"
              onClick={() => scrollToCard(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeIndex === i ? "w-6 bg-leaf" : "w-2 bg-white/25"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
