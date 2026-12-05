"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { PouchAnchor } from "@/components/three/PouchAnchor";
import { anchorState, useScene, wake } from "@/lib/pouch-store";
import { prefersReducedMotion } from "@/lib/capabilities";
import { PRODUCT } from "@/lib/products";
import { buy } from "@/content/site-copy";

/**
 * Product catalog: the live 360° pouch plus front, back and both-sides images.
 * Moving the cursor across the image, or over a thumbnail, scrolls to that view;
 * phones swipe. Without 3D the 360° view is simply left out.
 */
export function ProductGallery() {
  const mode = useScene((s) => s.mode);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const lockUntil = useRef(0);

  const slides = useMemo(() => buy.gallery.slides.filter((s) => s.key !== "spin" || mode !== "fallback"), [mode]);
  const count = slides.length;

  const go = useCallback((i: number, animate = true) => {
    const el = track.current;
    if (!el) return;
    indexRef.current = i;
    setIndex(i);
    lockUntil.current = performance.now() + 700;
    el.scrollTo({ left: i * el.clientWidth, behavior: animate && !prefersReducedMotion() ? "smooth" : "auto" });
  }, []);

  // Slides change when 3D turns out to be unavailable: start again from the first one.
  useEffect(() => go(0, false), [count, go]);

  // The 3D pouch floats above the page, so it only appears while its own slide is showing.
  useEffect(() => {
    anchorState("buy").presence = slides[index]?.key === "spin" ? 1 : 0;
    wake.fn();
  }, [index, slides]);

  // Keep the current view lined up when the stage changes size.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      lockUntil.current = performance.now() + 200;
      el.scrollTo({ left: indexRef.current * el.clientWidth, behavior: "auto" });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Swipes on phones.
  const onScroll = () => {
    const el = track.current;
    if (!el || performance.now() < lockUntil.current) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== indexRef.current) {
      indexRef.current = i;
      setIndex(i);
    }
  };

  const onHover = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * count)));
    if (i !== indexRef.current) go(i);
  };

  return (
    <div role="group" aria-label={buy.gallery.label} className="mx-auto w-full max-w-md">
      <div
        onPointerMove={onHover}
        data-cursor="View"
        className="relative aspect-[4/4.4] w-full overflow-hidden rounded-[2rem] bg-leaf ring-1 ring-forest/10"
      >
        <div aria-hidden="true" className="glow-white absolute inset-x-[2%] top-[4%] aspect-square" />
        <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[62%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-forest/15" />

        <div ref={track} onScroll={onScroll} className="no-scrollbar relative flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden">
          {slides.map((s, i) => (
            <div key={s.key} aria-hidden={i !== index} className="relative grid h-full w-full shrink-0 snap-center place-items-center">
              {s.key === "spin" ? (
                <PouchAnchor
                  id="buy"
                  initial={{ spin: 0.45, rotX: 0.05, particles: 0.3 }}
                  alt={`${PRODUCT.name} pouch`}
                  sizes="(min-width: 1024px) 26vw, 56vw"
                  className="w-[56%]"
                />
              ) : (
                <div className={`relative ${s.key === "both" ? "h-[94%] w-[94%]" : "h-[84%] w-[76%]"}`}>
                  <Image
                    src={s.image}
                    alt={s.alt}
                    fill
                    sizes="(min-width: 1024px) 400px, 80vw"
                    className="object-contain drop-shadow-[0_24px_24px_rgb(18_58_32/0.3)]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-forest shadow-soft">
          <span className="veg-mark" aria-label="Vegetarian" role="img" /> Pure veg
        </span>
      </div>

      <ul className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {slides.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              aria-label={`${buy.gallery.show}: ${s.label}`}
              aria-current={i === index ? "true" : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && i !== indexRef.current && go(i)}
              onFocus={() => i !== indexRef.current && go(i)}
              onClick={() => go(i)}
              className={`group flex w-full flex-col items-center gap-1 rounded-xl bg-white p-1.5 ring-2 transition ${
                i === index ? "ring-forest" : "ring-ink/10 hover:ring-forest/40"
              }`}
            >
              <span className="relative block aspect-square w-full overflow-hidden rounded-lg bg-leaf">
                <Image src={s.image} alt="" fill sizes="96px" className="object-contain p-1" />
                {s.key === "spin" && (
                  <span className="absolute inset-x-0 bottom-0 bg-forest/90 text-center font-display text-[0.7rem] font-bold text-white">360°</span>
                )}
              </span>
              <span className="text-xs font-semibold leading-tight text-ink/80">{s.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center text-xs text-ink/70">
        <span className="hidden [@media(hover:hover)]:inline">{buy.gallery.hintHover}</span>
        <span className="[@media(hover:hover)]:hidden">{buy.gallery.hintSwipe}</span>
      </p>
    </div>
  );
}
