import type { ReactNode } from "react";

/** Rounded-rectangle tag based on the logo's "PURE" badge shape. */
export function Badge({ children, tone = "forest", className = "" }: { children: ReactNode; tone?: "forest" | "leaf" | "white" | "red"; className?: string }) {
  const tones = {
    forest: "bg-forest text-white",
    leaf: "bg-leaf text-forest-deep",
    white: "bg-white text-forest",
    red: "bg-white text-purity-red ring-1 ring-purity-red/30",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-display text-xs font-bold uppercase tracking-[0.08em] ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Section eyebrow inside the logo's oval shape. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`oval-label ${className}`}>{children}</span>;
}
