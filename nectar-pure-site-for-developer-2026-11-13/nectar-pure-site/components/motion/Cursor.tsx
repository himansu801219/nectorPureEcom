"use client";
import { useEffect, useRef } from "react";
import { loadGsap } from "@/lib/use-lazy-gsap";
import { isFinePointer, prefersReducedMotion } from "@/lib/capabilities";

/**
 * Desktop-only cursor: a small green dot that grows into the logo's oval over
 * interactive elements, showing the element's data-cursor label ("Buy", "View").
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return;
    let cancelled = false;
    let teardown = () => {};
    // The native cursor stays until GSAP has loaded, so there is never a moment without one.
    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      teardown = start(gsap, el);
    });
    return () => {
      cancelled = true;
      teardown();
    };
  }, []);

  function start(gsap: Awaited<ReturnType<typeof loadGsap>>["gsap"], el: HTMLDivElement) {
    document.documentElement.classList.add("has-cursor");
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    let shown = false;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!shown) {
        gsap.set(el, { x: e.clientX, y: e.clientY });
        gsap.to(el, { autoAlpha: 1, duration: 0.3 });
        shown = true;
      }
      xTo(e.clientX);
      yTo(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor], a, button, [role='button'], summary, label");
      const text = target?.dataset.cursor ?? "";
      if (label.current) label.current.textContent = text;
      gsap.to(el, {
        width: target ? (text ? 72 : 28) : 12,
        height: target ? (text ? 46 : 28) : 12,
        backgroundColor: target ? (text ? "rgba(19,148,27,0.92)" : "rgba(19,148,27,0.18)") : "rgba(19,148,27,1)",
        boxShadow: target && !text ? "0 0 0 1.5px rgba(19,148,27,0.5)" : "none",
        duration: 0.35,
        ease: "expo.out",
      });
    };
    const leave = () => gsap.to(el, { autoAlpha: 0, duration: 0.2 }).then(() => (shown = false));

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }

  return (
    <div
      ref={dot}
      aria-hidden="true"
      className="cursor pointer-events-none invisible fixed left-0 top-0 z-[90] grid size-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[50%] bg-pure-green opacity-0 mix-blend-normal"
    >
      <span ref={label} className="font-display text-xs font-bold uppercase tracking-wider text-white" />
    </div>
  );
}
