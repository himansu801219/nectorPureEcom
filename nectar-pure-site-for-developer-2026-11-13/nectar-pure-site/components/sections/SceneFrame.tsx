"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import "./process-scenes.css";

/** An animated SVG scene that pauses while off screen, so it costs nothing until it's seen. */
export function SceneFrame({ viewBox, label, children }: { viewBox: string; label: string; children: ReactNode }) {
  const ref = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <svg ref={ref} viewBox={viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid slice" className="ps block h-full w-full" data-paused={paused}>
      {children}
    </svg>
  );
}
