"use client";
import Link from "next/link";
import { useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { isFinePointer, prefersReducedMotion } from "@/lib/capabilities";

type Variant = "primary" | "forest" | "light" | "ghost" | "outline" | "whatsapp";
type Size = "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-display font-bold tracking-tight transition-[background-color,color,box-shadow,transform] duration-300 ease-out-soft active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 min-h-11";

// Primary uses 19px bold text so white on pure-green qualifies as WCAG "large text".
const variants: Record<Variant, string> = {
  primary: "bg-pure-green text-white shadow-glow hover:bg-forest",
  forest: "bg-forest text-white hover:bg-forest-deep shadow-soft",
  light: "bg-white text-forest hover:bg-leaf shadow-soft",
  // No backdrop blur: ghost buttons sit on the flat green surface, where a blur shows nothing but costs GPU time.
  ghost: "bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20",
  outline: "bg-transparent text-forest ring-2 ring-forest hover:bg-forest hover:text-white",
  whatsapp: "bg-white text-forest ring-2 ring-forest/15 hover:ring-forest",
};
const pad: Record<Size, string> = { md: "px-5 py-2.5", lg: "px-7 py-3.5" };
const sizeClass = (variant: Variant, size: Size) =>
  `${pad[size]} ${variant === "primary" || size === "lg" ? "text-[1.1875rem]" : "text-base"}`;

function useMagnetic<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * 0.22;
      const y = (e.clientY - (r.top + r.height / 2)) * 0.32;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => (el.style.translate = `${x}px ${y}px`));
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.transition = "translate .6s cubic-bezier(.22,1,.36,1), background-color .3s, color .3s, box-shadow .3s";
      el.style.translate = "0px 0px";
      setTimeout(() => (el.style.transition = ""), 600);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return ref;
}

type Common = { variant?: Variant; size?: Size; children: ReactNode; className?: string; cursor?: string; full?: boolean };

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  cursor,
  full,
  children,
  ...rest
}: Common & ComponentPropsWithoutRef<"button">) {
  const ref = useMagnetic<HTMLButtonElement>();
  return (
    <button
      ref={ref}
      type="button"
      data-cursor={cursor}
      className={`${base} ${variants[variant]} ${sizeClass(variant, size)} ${full ? "w-full md:w-auto" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  cursor,
  full,
  children,
  href,
  external,
  ...rest
}: Common & { href: string; external?: boolean } & Omit<ComponentPropsWithoutRef<"a">, "href">) {
  const ref = useMagnetic<HTMLAnchorElement>();
  const cls = `${base} ${variants[variant]} ${sizeClass(variant, size)} ${full ? "w-full md:w-auto" : ""} ${className}`;
  if (external) {
    return (
      <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" data-cursor={cursor} className={cls} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link ref={ref} href={href} data-cursor={cursor} className={cls} {...rest}>
      {children}
    </Link>
  );
}
