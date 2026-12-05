"use client";
import { useLayoutEffect, type DependencyList, type RefObject } from "react";
import { pageSettled } from "./page-settled";

export type GsapModule = typeof import("./gsap");

let loader: Promise<GsapModule> | null = null;
/** Downloads GSAP + plugins once (in parallel with hydration; it is small). */
export const loadGsap = () => (loader ??= import("./gsap"));

/**
 * Like useGSAP, but GSAP is fetched lazily. Everything created inside `setup`
 * (tweens, ScrollTriggers, matchMedia, SplitText) is recorded in a gsap.context
 * scoped to `scope` and reverted on unmount or when `deps` change.
 *
 * It must be a layout effect. A pinned section sits inside ScrollTrigger's pin-spacer, so
 * the pin has to be undone before React removes the section, and React runs plain effect
 * cleanups only after that. Otherwise leaving the page throws "removeChild ... not a child".
 */
export function useLazyGSAP(
  setup: (g: GsapModule) => void | (() => void),
  scope?: RefObject<HTMLElement | null>,
  deps: DependencyList = [],
) {
  useLayoutEffect(() => {
    let cancelled = false;
    let ctx: { revert: () => void } | undefined;
    let cleanup: void | (() => void);
    // Building the scroll animations measures the whole page (a few hundred ms on a
    // budget phone), so it waits until the page has loaded and gone quiet. Nothing is
    // hidden before this runs: reveals only pre-hide content still below the fold.
    Promise.all([loadGsap(), pageSettled()]).then(([g]) => {
      if (cancelled) return;
      ctx = g.gsap.context(() => {
        cleanup = setup(g);
      }, scope?.current ?? undefined);
    });
    return () => {
      cancelled = true;
      if (typeof cleanup === "function") cleanup();
      ctx?.revert();
    };
    // `setup` is intentionally excluded: callers pass the values it depends on in `deps`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
