"use client";
import { useEffect, useRef } from "react";
import { preloader } from "@/content/site-copy";

/**
 * First-visit preloader. The draw-on animation and the 1.5 s cut-off are pure
 * CSS (so it can never hang), JS only reports real loading progress and
 * dismisses it early once the hero assets are in. Skipped for repeat visits
 * in the same session and for reduced-motion users.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || document.documentElement.hasAttribute("data-seen")) return;
    try {
      sessionStorage.setItem("np-seen", "1");
    } catch {}

    const started = performance.now();
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("[data-preload] img, img[data-preload]"));
    const tasks: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      ...imgs.map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); }),
      ),
    ];
    let done = 0;
    const update = () => {
      done += 1;
      if (bar.current) bar.current.style.transform = `scaleX(${done / tasks.length})`;
    };
    tasks.forEach((t) => t.then(update));

    let cancelled = false;
    Promise.all(tasks).then(() => {
      // Let the logo finish drawing quickly before revealing the page.
      const wait = Math.max(0, 400 - (performance.now() - started));
      setTimeout(() => {
        if (!cancelled) el.dataset.done = "true";
      }, wait);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div ref={root} className="preloader grain" aria-hidden="true">
      <div className="relative flex w-[min(78vw,420px)] flex-col items-center">
        <svg viewBox="0 0 400 200" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          <ellipse className="preloader-oval" cx="200" cy="100" rx="196" ry="96" stroke="var(--white)" strokeWidth="3" pathLength={1} />
        </svg>
        <div className="flex aspect-[2/1] w-full flex-col items-center justify-center">
          <div className="preloader-brand flex items-center gap-2">
            <span className="font-display text-[clamp(2.4rem,9vw,3.6rem)] font-extrabold leading-none tracking-tight text-white">{preloader.brand}</span>
            <span className="pure-badge text-[clamp(1.2rem,4vw,1.6rem)]">{preloader.badge}</span>
          </div>
          {/* Red tagline sits on a white pill for contrast, as on the logo's white oval. */}
          <span className="preloader-tag mt-3 rounded-full bg-white px-3 py-0.5 font-script text-[clamp(1.1rem,4vw,1.4rem)] text-purity-red">
            {preloader.tagline}
          </span>
        </div>
        <div className="mt-8 h-[3px] w-28 overflow-hidden rounded-full bg-white/15">
          <div ref={bar} className="preloader-bar h-full w-full scale-x-0 bg-white" />
        </div>
      </div>
    </div>
  );
}
