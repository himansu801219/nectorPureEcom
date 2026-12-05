"use client";
// Lightweight scroll helpers, kept apart from lib/gsap.ts so that importing them
// never pulls GSAP into the initial JavaScript bundle.
import type Lenis from "lenis";

/** The active Lenis instance (desktop only), so drawers can pause scrolling. */
export const smooth: { lenis: Lenis | null } = { lenis: null };

export function lockScroll(lock: boolean) {
  if (smooth.lenis) (lock ? smooth.lenis.stop() : smooth.lenis.start());
  document.documentElement.style.overflow = lock ? "hidden" : "";
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (smooth.lenis) smooth.lenis.scrollTo(el, { offset: -8, duration: 1.4 });
  else el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
