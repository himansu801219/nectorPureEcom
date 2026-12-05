"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { smooth } from "@/lib/scroll";
import { loadGsap, useLazyGSAP } from "@/lib/use-lazy-gsap";
import { isTouch, prefersReducedMotion } from "@/lib/capabilities";

/**
 * Global motion layer (GSAP and Lenis are loaded after first paint):
 *  - Lenis smooth scroll on desktop (native scroll on touch), synced to ScrollTrigger
 *  - [data-reveal]  → fade/slide in when scrolled into view (fade only with reduced motion)
 *  - [data-split]   → headline lines slide up from a mask
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Lenis lives for the whole session.
  useEffect(() => {
    // No smooth scrolling in the admin panel: tables and forms should scroll normally.
    if (prefersReducedMotion() || isTouch() || window.location.pathname.startsWith("/admin")) return;
    let destroy = () => {};
    let cancelled = false;
    Promise.all([import("lenis"), loadGsap()]).then(([{ default: Lenis }, { gsap, ScrollTrigger }]) => {
      if (cancelled) return;
      const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: -8 } });
      smooth.lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      destroy = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        smooth.lenis = null;
      };
    });
    return () => {
      cancelled = true;
      destroy();
    };
  }, []);

  // Start every new page at the top. Lenis keeps its own position (and ignores
  // scrollTo while stopped by a drawer), so reset both after the new page paints.
  const firstPage = useRef(true);
  useEffect(() => {
    // Not on first load: the visitor may already be scrolling while the page finishes loading.
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    if (window.location.hash) return;
    const raf = requestAnimationFrame(() => {
      smooth.lenis?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  useLazyGSAP(
    ({ gsap, ScrollTrigger, SplitText }) => {
      const reduce = prefersReducedMotion();
      const vh = window.innerHeight;

      // Only elements still below the fold get a hidden start state, so nothing
      // already on screen ever flickers when the animation code arrives.
      const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]").filter((el) => el.getBoundingClientRect().top > vh * 0.92);
      if (reveals.length) {
        gsap.set(reveals, reduce ? { autoAlpha: 0 } : { autoAlpha: 0, y: 32 });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { autoAlpha: 1, y: 0, duration: reduce ? 0.4 : 1, ease: "expo.out", stagger: 0.08, overwrite: true }),
        });
      }

      if (!reduce) {
        gsap.utils
          .toArray<HTMLElement>("[data-split]")
          .filter((el) => el.getBoundingClientRect().top > vh * 0.9)
          .forEach((el) => {
            SplitText.create(el, {
              type: "lines",
              mask: "lines",
              linesClass: "split-line",
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 115,
                  duration: 1.15,
                  ease: "expo.out",
                  stagger: 0.09,
                  scrollTrigger: { trigger: el, start: "top 88%", once: true },
                }),
            });
          });
      }

      // Sections create their pinned ScrollTriggers before this runs; put them in
      // page order and re-measure once fonts and images have settled.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      const refresh = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refresh);
      window.addEventListener("load", refresh, { once: true });
      return () => window.removeEventListener("load", refresh);
    },
    undefined,
    [pathname],
  );

  return <>{children}</>;
}
