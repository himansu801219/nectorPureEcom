"use client";
import { useRef } from "react";
import dynamic from "next/dynamic";
import { useLazyGSAP } from "@/lib/use-lazy-gsap";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon, type IconName } from "@/components/ui/Icon";
import { processCopy } from "@/content/site-copy";

// The scenes are decorative and sit far down the page, so they load after first paint.
const ProcessScene = dynamic(() => import("./ProcessScenes").then((m) => m.ProcessScene), { ssr: false });

const ICONS: IconName[] = ["sourcing", "cleaning", "drying", "grinding", "packing"];

export function Process() {
  const root = useRef<HTMLElement>(null);

  useLazyGSAP(
    ({ gsap }) => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-progress]",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: { trigger: "[data-steps]", start: "top 65%", end: "bottom 65%", scrub: 0.4 },
          },
        );
        gsap.utils.toArray<HTMLElement>("[data-step]", root.current).forEach((step) => {
          const icon = step.querySelector("[data-icon]");
          const tl = gsap.timeline({ scrollTrigger: { trigger: step, start: "top 72%", toggleActions: "play none none reverse" } });
          tl.fromTo(icon, { scale: 0.5, rotate: -25, backgroundColor: "#FFFFFF", color: "#1E5631" }, { scale: 1, rotate: 0, backgroundColor: "#13941B", color: "#FFFFFF", duration: 0.7, ease: "expo.out" })
            .from(step.querySelector("[data-step-body]"), { autoAlpha: 0, y: 28, duration: 0.8, ease: "expo.out" }, 0.05);
        });
      });
    },
    root,
  );

  return (
    <section ref={root} id="process" aria-labelledby="process-title" className="section-pad relative bg-leaf">
      <div className="container-x grid gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-4">
          <div className="md:sticky md:top-[calc(var(--header-h)+2rem)]">
            <Eyebrow className="text-forest">{processCopy.eyebrow}</Eyebrow>
            <h2 id="process-title" data-split className="mt-4 text-display text-ink">{processCopy.title}</h2>
          </div>
        </div>

        <ol data-steps className="relative md:col-span-8">
          {/* Track + scroll-driven progress line */}
          <span aria-hidden="true" className="absolute bottom-6 left-[1.3rem] top-6 w-[3px] rounded-full bg-forest/15 md:left-[1.6rem]" />
          <span data-progress aria-hidden="true" className="absolute bottom-6 left-[1.3rem] top-6 w-[3px] origin-top rounded-full bg-pure-green md:left-[1.6rem]" />
          {processCopy.steps.map((s, i) => (
            <li key={s.title} data-step className="relative flex gap-3 pb-8 last:pb-0 md:gap-5 md:pb-10">
              <span data-icon className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-white text-forest shadow-soft ring-4 ring-leaf md:size-[3.4rem]">
                <Icon name={ICONS[i]} size={24} />
              </span>
              <article data-step-body className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft sm:flex-row">
                <div className="aspect-[16/10] shrink-0 overflow-hidden bg-forest/10 sm:w-[46%]">
                  <ProcessScene index={i} label={s.alt} />
                </div>
                <div className="flex flex-col justify-center p-5 md:p-6">
                  <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-forest">Step {i + 1}</p>
                  <h3 className="mt-1 text-xl text-ink lg:text-2xl">{s.title}</h3>
                  <p className="mt-2 text-ink/75">{s.body}</p>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
