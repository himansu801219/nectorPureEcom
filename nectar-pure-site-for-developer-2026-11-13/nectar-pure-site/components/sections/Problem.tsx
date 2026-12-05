"use client";
import { useRef } from "react";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { anchorState, boxes, useScene } from "@/lib/pouch-store";
import { PouchAnchor } from "@/components/three/PouchAnchor";
import { Eyebrow } from "@/components/ui/Badge";
import { SpiceJar } from "./SpiceJar";
import { problem } from "@/content/site-copy";

// Where the ten jars stand (percent of the stage): a loose group on a counter, not a grid.
// Further back means higher up and smaller, as in a photo; w is the jar's width.
const SPOTS = [
  { l: 9, t: 8, w: 19 }, { l: 32, t: 2, w: 20 }, { l: 57, t: 6, w: 19 }, { l: 78, t: 17, w: 18 },
  { l: 0, t: 32, w: 22 }, { l: 23, t: 27, w: 23 }, { l: 49, t: 30, w: 22 }, { l: 72, t: 41, w: 23 },
  { l: 13, t: 58, w: 26 }, { l: 45, t: 61, w: 27 },
];

export function Problem() {
  const root = useRef<HTMLElement>(null);
  const mode = useScene((s) => s.mode);

  useLazyGSAP(
    ({ gsap }) => {
      const st = anchorState("problem", { presence: 0 });
      const stage = root.current!.querySelector<HTMLElement>("[data-stage]")!;
      const anchorEl = root.current!.querySelector<HTMLElement>("[data-pouch-anchor]")!;
      const jars = gsap.utils.toArray<HTMLElement>("[data-jar]", root.current);
      const num = root.current!.querySelector<HTMLElement>("[data-count]")!;
      const unit = root.current!.querySelector<HTMLElement>("[data-unit]")!;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const mobile = window.innerWidth < 768;
        const counter = { n: 10 };
        gsap.set(anchorEl, { scale: 0.2, autoAlpha: 0 });
        st.presence = 0;

        const tl = gsap.timeline({
          defaults: { ease: "power3.inOut" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: mobile ? "+=150%" : "+=220%",
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // First the jars shake harder as you scroll, then they fly to the centre,
        // pouring as they go, and shrink into the pouch. Offsets come from layout
        // (offsetLeft/Top), which transforms don't affect, so they stay correct
        // when ScrollTrigger re-measures on resize.
        tl.fromTo(boxes, { level: 0 }, { level: 1, duration: 0.35, ease: "power1.in" }, 0);
        const FLY = 0.32;
        jars.forEach((jar, i) => {
          tl.to(
            jar,
            {
              x: () => stage.offsetWidth / 2 - (jar.offsetLeft + jar.offsetWidth / 2),
              y: () => stage.offsetHeight / 2 - (jar.offsetTop + jar.offsetHeight / 2),
              scale: 0.06,
              autoAlpha: 0,
              duration: 1,
            },
            FLY + 0.045 * i,
          );
        });
        tl.to(counter, {
          n: 1,
          duration: 1.2,
          ease: "power2.inOut",
          onUpdate: () => {
            const n = Math.max(1, Math.round(counter.n));
            num.textContent = String(n);
            unit.textContent = n === 1 ? problem.counterTo.replace(/^1\s*/, "") : problem.counterFrom.replace(/^10\s*/, "");
          },
        }, FLY);
        tl.to(anchorEl, { scale: 1, autoAlpha: 1, duration: 0.7, ease: "expo.out" }, FLY + 0.85);
        tl.to(st, { presence: 1, duration: 0.5, ease: "none" }, FLY + 0.8);
        tl.fromTo(st, { rotY: -1.2 }, { rotY: 0.25, duration: 0.9 }, FLY + 0.8);
        tl.from("[data-problem-body]", { autoAlpha: 0, y: 20, duration: 0.5 }, FLY + 1.2);

        return () => {
          st.presence = 1;
          boxes.level = 0;
          gsap.set(anchorEl, { clearProps: "transform,opacity,visibility" });
        };
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        st.presence = 1;
        num.textContent = "1";
        unit.textContent = problem.counterTo.replace(/^1\s*/, "");
      });
    },
    root,
  );

  return (
    <section ref={root} id="problem" aria-labelledby="problem-title" className="relative flex min-h-[100svh] items-center overflow-hidden bg-cream pt-[var(--header-h)]">
      <div className="container-x relative grid w-full items-center gap-8 py-10 md:grid-cols-12">
        <div className="relative z-10 md:col-span-5">
          <Eyebrow className="text-forest">{problem.eyebrow}</Eyebrow>
          <h2 id="problem-title" data-split className="mt-5 text-display text-ink">{problem.title}</h2>
          <p className="mt-6 flex items-baseline gap-3 font-display font-extrabold text-forest" aria-live="off">
            <span data-count className="text-[clamp(4rem,3rem+6vw,8rem)] leading-none tabular-nums">10</span>
            <span data-unit className="text-title">{problem.counterFrom.replace(/^10\s*/, "")}</span>
          </p>
          <span className="sr-only">{`${problem.counterFrom} become ${problem.counterTo}.`}</span>
          <p data-problem-body className="mt-4 max-w-sm text-lead text-ink/80">{problem.body}</p>
        </div>

        <div data-stage className="relative mx-auto aspect-square w-full max-w-[min(92vw,640px)] md:col-span-7">
          {problem.jars.map((jar, i) => (
            <div
              key={jar.slug}
              data-jar={jar.slug}
              className="absolute aspect-[1/1.15] will-change-transform"
              style={{ left: `${SPOTS[i].l}%`, top: `${SPOTS[i].t}%`, width: `${SPOTS[i].w}%` }}
            >
              <SpiceJar slug={jar.slug} name={jar.name} english={jar.english} hidden={mode === "3d"} />
            </div>
          ))}
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <PouchAnchor id="problem" initial={{ presence: 0 }} className="w-[38%]" float={false} />
          </div>
        </div>
      </div>
    </section>
  );
}
