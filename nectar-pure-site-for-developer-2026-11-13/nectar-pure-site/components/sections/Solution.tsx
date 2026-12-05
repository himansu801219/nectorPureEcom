"use client";
import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { scrollToId } from "@/lib/scroll";
import { anchorState, solution as scene, useScene } from "@/lib/pouch-store";
import { PouchAnchor } from "@/components/three/PouchAnchor";
import { Eyebrow } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { product, solution } from "@/content/site-copy";

// Where each spice floats, as percent of the section: x, y on wide screens, mx, my on phones.
// Hand-placed to feel scattered while staying clear of the headline in the middle.
const SPOTS = [
  { x: 8, y: 25, mx: 13, my: 16 }, { x: 24, y: 19, mx: 38, my: 14 }, { x: 41, y: 22, mx: 63, my: 16 }, { x: 59, y: 18, mx: 87, my: 14 },
  { x: 76, y: 23, mx: 19, my: 28 }, { x: 92, y: 20, mx: 50, my: 27 }, { x: 11, y: 52, mx: 81, my: 28 }, { x: 89, y: 50, mx: 19, my: 66 },
  { x: 7, y: 78, mx: 50, my: 67 }, { x: 24, y: 83, mx: 81, my: 66 }, { x: 41, y: 76, mx: 13, my: 80 }, { x: 59, y: 84, mx: 38, my: 79 },
  { x: 76, y: 77, mx: 63, my: 81 }, { x: 93, y: 82, mx: 87, my: 79 },
];

export function Solution() {
  const root = useRef<HTMLElement>(null);
  const mode = useScene((s) => s.mode);

  useLazyGSAP(
    ({ gsap }) => {
      const el = root.current!;
      const st = anchorState("solution", { presence: 0 });
      const anchor = el.querySelector<HTMLElement>("[data-pouch-anchor]")!;
      const slots = gsap.utils.toArray<HTMLElement>("[data-spice-slot]", el);
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const mobile = window.innerWidth < 768;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: mobile ? "+=300%" : "+=420%",
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        const words = gsap.utils.toArray<HTMLElement>("[data-word]", el);
        const word = (node: HTMLElement, from: number, peak: number, to: number) => {
          tl.fromTo(node, { autoAlpha: 0, scale: 0.55 }, { autoAlpha: 1, scale: 1, duration: peak - from, ease: "power2.in" }, from);
          tl.to(node, { autoAlpha: 0, scale: 1.3, duration: to - peak, ease: "power2.out" }, peak);
        };

        tl.fromTo(scene, { p: 0 }, { p: 1, duration: 1 }, 0);
        tl.to("[data-spice-label]", { autoAlpha: 0, duration: 0.05 }, 0.08);
        tl.to("[data-sol-intro]", { autoAlpha: 0, scale: 0.86, duration: 0.06, ease: "power2.in" }, 0.09);

        // Where 3D is unavailable the photos themselves rush to the centre and vanish.
        slots.forEach((slot, i) => {
          tl.to(slot, {
            x: () => el.offsetWidth / 2 - (slot.offsetLeft + slot.offsetWidth / 2),
            y: () => el.offsetHeight / 2 - (slot.offsetTop + slot.offsetWidth / 2),
            rotation: 200 + i * 20,
            scale: 0.2,
            autoAlpha: 0,
            duration: 0.26,
            ease: "power3.in",
          }, 0.14);
        });

        word(words[0], 0.18, 0.4, 0.47);
        word(words[1], 0.47, 0.57, 0.67);
        word(words[2], 0.66, 0.76, 0.87);

        // Warm light from the blast, settling into a glow behind the pouch.
        tl.fromTo("[data-sol-glow]", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1.25, duration: 0.05, ease: "power3.out" }, 0.395);
        tl.to("[data-sol-glow]", { autoAlpha: 0.45, scale: 1, duration: 0.2 }, 0.47);

        // The pouch arrives torn open just as the vortex starts to feed it.
        tl.to("[data-sol-pouch]", { autoAlpha: 1, duration: 0.04 }, 0.6);
        // It waits lower and smaller, leaving room for the tornado above it.
        const low = () => window.innerHeight * 0.09;
        gsap.set(anchor, { scale: 0.25, y: low });
        tl.to(anchor, { scale: 0.72, duration: 0.07, ease: "back.out(1.4)" }, 0.6);
        tl.fromTo(st, { presence: 0, rotY: -0.5, open: 0 }, { presence: 1, rotY: -0.22, open: 1, duration: 0.06 }, 0.6);
        // It swells a little with each gulp of powder.
        for (let i = 0; i < 5; i++) {
          tl.to(anchor, { scale: 0.75, duration: 0.018, ease: "sine.out" }, 0.68 + i * 0.036);
          tl.to(anchor, { scale: 0.72, duration: 0.018, ease: "sine.in" }, 0.698 + i * 0.036);
        }
        // Sealed: the top closes and the pack turns to face you with a pop.
        tl.to(st, { open: 0, rotY: 0, duration: 0.05, ease: "power2.inOut" }, 0.87);
        tl.to(anchor, { scale: 1.12, y: 0, duration: 0.03, ease: "power2.out" }, 0.875);
        tl.to(anchor, { scale: 1, duration: 0.05, ease: "elastic.out(1, 0.45)" }, 0.905);
        tl.to("[data-sol-glow]", { autoAlpha: 1, scale: 1.1, duration: 0.05, ease: "power2.out" }, 0.875);
        tl.to(st, { idle: 0.6, duration: 0.05 }, 0.92);
        tl.fromTo("[data-sol-end]", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power3.out" }, 0.9);

        return () => {
          scene.p = 0;
          Object.assign(st, { presence: 0, open: 0, rotY: 0, idle: 0 });
        };
      });

      // Reduced motion: the spices and headline simply stay on screen, with no pouch or animation.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        st.presence = 0;
      });
    },
    root,
  );

  return (
    <section ref={root} id="solution" aria-labelledby="solution-title" className="solution-section grain relative isolate h-[100svh] overflow-hidden bg-forest-deep text-white">
      <div data-sol-glow aria-hidden="true" className="sol-glow invisible opacity-0" />

      {solution.words.map((w, i) => (
        <p key={w} data-word aria-hidden="true" className="sol-word invisible opacity-0" style={{ top: ["50%", "30%", "60%"][i] }}>{w}</p>
      ))}

      {/* A real list for screen readers; the same names label the spices on screen. */}
      <ul className="absolute inset-0" aria-label="The 14 ingredients">
        {solution.spices.map((s, i) => {
          const spot = SPOTS[i];
          return (
            <li
              key={s.key}
              data-spice-slot={s.key}
              className="sol-slot will-change-transform"
              style={{ "--x": `${spot.x}%`, "--y": `${spot.y}%`, "--mx": `${spot.mx}%`, "--my": `${spot.my}%` } as CSSProperties}
            >
              <Image
                src={`/spices/${s.key}.webp`}
                alt=""
                fill
                sizes="(min-width: 768px) 11vw, 21vw"
                className="object-contain transition-opacity duration-500"
                style={{ opacity: mode === "3d" ? 0 : 1 }}
              />
              <span data-spice-label className="sol-label">{s.name}</span>
            </li>
          );
        })}
      </ul>

      <div data-sol-intro className="absolute inset-x-0 top-1/2 mx-auto max-w-[88vw] -translate-y-1/2 px-2 text-center md:max-w-[46vw]">
        <Eyebrow className="text-leaf">{solution.eyebrow}</Eyebrow>
        <h2 id="solution-title" className="mt-3 text-[clamp(2.1rem,1.2rem+3.4vw,4.5rem)] font-extrabold leading-[1.02] text-white">{solution.title}</h2>
        <p className="mt-3 text-white/80 md:text-lead">{solution.intro}</p>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-leaf/80 motion-reduce:hidden">{solution.hint}</p>
      </div>

      <div data-sol-pouch className="sol-pouch invisible opacity-0">
        <PouchAnchor id="solution" initial={{ presence: 0 }} alt={`${product.name} pouch`} sizes="(min-width: 768px) 26vw, 56vw" className="sol-pouch-size" float={false} />
      </div>

      <div data-sol-end className="invisible absolute inset-x-0 top-[calc(var(--header-h)+0.5rem)] px-4 text-center opacity-0">
        <p className="text-[clamp(1.9rem,1.1rem+3vw,3.75rem)] font-display font-extrabold leading-[1.04] text-white">{solution.endTitle}</p>
        <p className="mx-auto mt-2 max-w-xl text-white/80 md:text-lead">{solution.endBody}</p>
      </div>
      <div data-sol-end className="invisible absolute inset-x-0 bottom-[3.5svh] hidden justify-center opacity-0 md:flex">
        <Button variant="primary" size="lg" onClick={() => scrollToId("buy")}>{solution.cta}</Button>
      </div>
    </section>
  );
}
