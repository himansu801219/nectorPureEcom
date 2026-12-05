"use client";
import { useRef } from "react";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { anchorState } from "@/lib/pouch-store";
import { PouchAnchor } from "@/components/three/PouchAnchor";
import { Eyebrow } from "@/components/ui/Badge";
import { inside, product } from "@/content/site-copy";

const DOT: Record<string, string> = {
  turmeric: "var(--spice-turmeric)",
  chilli: "var(--spice-chilli)",
  cumin: "var(--spice-cumin)",
  coriander: "var(--spice-coriander)",
};

function IngredientCard({ name, line, color, i, className = "" }: { name: string; line: string; color: string; i: number; className?: string }) {
  return (
    <li data-card className={`rounded-[var(--radius-card)] bg-white/[0.07] p-3.5 ring-1 ring-white/12 backdrop-blur-md lg:p-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 font-display text-xs font-bold text-white">
          {String(i + 1).padStart(2, "0")}
        </span>
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: DOT[color] }} />
        <h3 className="text-base leading-tight text-white lg:text-lg">{name}</h3>
      </div>
      <p className="mt-1.5 pl-11 text-sm text-white/80 lg:text-[0.95rem]">{line}</p>
    </li>
  );
}

export function Inside() {
  const root = useRef<HTMLElement>(null);
  const left = inside.groups.slice(0, 3);
  const right = inside.groups.slice(3);

  useLazyGSAP(
    ({ gsap }) => {
      const st = anchorState("inside", { rotY: 0 });
      const deskCards = gsap.utils.toArray<HTMLElement>("[data-desk] [data-card]", root.current);
      const mobCards = gsap.utils.toArray<HTMLElement>("[data-mob] [data-card]", root.current);
      const mm = gsap.matchMedia();

      mm.add(
        { desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)", mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)" },
        (ctx) => {
          const { desktop } = ctx.conditions as { desktop: boolean };
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              // Keep the pin short on phones so nobody feels trapped.
              end: desktop ? "+=200%" : "+=150%",
              pin: true,
              scrub: 0.7,
              anticipatePin: 1,
            },
          });
          tl.fromTo(st, { rotY: -0.5, open: 0, burst: 0 }, { rotY: 0, duration: 0.6, ease: "power2.out" }, 0)
            .to(st, { open: 1, duration: 0.6, ease: "power2.inOut" }, 0.4)
            .to(st, { burst: 1, duration: 0.9, ease: "power2.out" }, 0.75);

          if (desktop) {
            tl.from(deskCards, { autoAlpha: 0, x: (i) => (i < 3 ? -40 : 40), duration: 0.5, stagger: 0.22, ease: "power3.out" }, 1);
          } else {
            // Phones: one card at a time in the same spot.
            gsap.set(mobCards, { autoAlpha: 0, y: 24 });
            mobCards.forEach((c, i) => {
              tl.to(c, { autoAlpha: 1, y: 0, duration: 0.3 }, 1 + i * 0.45);
              if (i < mobCards.length - 1) tl.to(c, { autoAlpha: 0, y: -24, duration: 0.3 }, 1.35 + i * 0.45);
            });
          }
          return () => Object.assign(st, { open: 0, burst: 0, rotY: 0 });
        },
      );

      mm.add("(prefers-reduced-motion: reduce)", () => {
        Object.assign(st, { open: 1, burst: 0, rotY: 0 });
      });
    },
    root,
  );

  return (
    <section ref={root} id="inside" aria-labelledby="inside-title" className="surface-forest grain relative overflow-hidden">
      {/* Sized to exactly one screen: this block is pinned, so nothing may overflow it. */}
      <div className="container-x flex min-h-[100svh] flex-col justify-center pb-8 pt-[calc(var(--header-h)+0.5rem)]">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="text-leaf">{inside.eyebrow}</Eyebrow>
          <h2 id="inside-title" data-split className="mt-3 text-title text-white lg:text-[clamp(2.2rem,1.2rem+2.2vw,3.4rem)] lg:leading-[1.05]">{inside.title}</h2>
          <p className="mt-2 text-white/80 lg:text-lead">{inside.intro}</p>
        </div>

        <div className="mt-5 grid items-center gap-4 md:mt-8 md:grid-cols-[1fr_minmax(0,0.75fr)_1fr] md:gap-6 lg:gap-8">
          <ul data-desk className="hidden space-y-3 md:block">
            {left.map((g, i) => <IngredientCard key={g.name} {...g} i={i} />)}
          </ul>
          <div className="relative grid place-items-center">
            <PouchAnchor
              id="inside"
              initial={{ rotY: 0 }}
              className="w-[min(40vw,200px,calc((100svh-24rem)*0.68))] md:w-[min(22vw,270px,calc((100svh-16rem)*0.68))]"
              float={false}
            />
          </div>
          <ul data-desk className="hidden space-y-3 md:block">
            {right.map((g, i) => <IngredientCard key={g.name} {...g} i={i + 3} />)}
          </ul>
          {/* Phones: the same cards stacked in one slot. */}
          <ul data-mob className="relative min-h-[8.5rem] md:hidden motion-reduce:min-h-0 motion-reduce:space-y-3">
            {inside.groups.map((g, i) => (
              <IngredientCard key={g.name} {...g} i={i} className="absolute inset-x-0 top-0 motion-reduce:static" />
            ))}
          </ul>
        </div>

        <p className="mx-auto mt-6 hidden max-w-3xl text-center text-sm text-white/70 md:block">
          <span className="font-semibold text-white">{inside.fullListLabel}:</span> {product.ingredients} {product.claims}
        </p>
      </div>
    </section>
  );
}
