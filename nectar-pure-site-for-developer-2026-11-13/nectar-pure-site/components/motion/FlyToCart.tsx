"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";
import { prefersReducedMotion } from "@/lib/capabilities";

/** On "Add to cart", a small pouch jumps from the button into the header cart. */
export function FlyToCart() {
  const flyFrom = useCart((s) => s.flyFrom);

  useEffect(() => {
    if (!flyFrom || prefersReducedMotion()) return;
    const target = document.getElementById("cart-button");
    if (!target) return;
    const t = target.getBoundingClientRect();
    const size = 56;
    const img = document.createElement("img");
    img.src = "/product/pack-thumb.webp";
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    Object.assign(img.style, {
      position: "fixed",
      left: "0px",
      top: "0px",
      width: `${size}px`,
      height: "auto",
      zIndex: "95",
      pointerEvents: "none",
      filter: "drop-shadow(0 10px 14px rgba(18,58,32,.35))",
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(img);

    const sx = flyFrom.x + flyFrom.w / 2 - size / 2;
    const sy = flyFrom.y + flyFrom.h / 2 - size / 2;
    const ex = t.left + t.width / 2 - size / 2;
    const ey = t.top + t.height / 2 - size / 2;
    const midX = (sx + ex) / 2;
    const midY = Math.min(sy, ey) - 120;

    const anim = img.animate(
      [
        { transform: `translate(${sx}px, ${sy}px) scale(.6) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${sx}px, ${sy - 30}px) scale(1.1) rotate(-8deg)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${midX}px, ${midY}px) scale(.9) rotate(10deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${ex}px, ${ey}px) scale(.25) rotate(0deg)`, opacity: 0.4 },
      ],
      { duration: 900, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" },
    );
    anim.onfinish = () => {
      img.remove();
      // Springy "landed" bounce on the cart icon (the one place bounce is allowed).
      target.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }],
        { duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" },
      );
    };
    return () => {
      anim.cancel();
      img.remove();
    };
  }, [flyFrom]);

  return null;
}
