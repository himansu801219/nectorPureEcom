"use client";
import { useEffect, type ReactNode } from "react";
import { LazyMotion, MotionConfig } from "framer-motion";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { useCart } from "@/lib/cart-store";

// Framer Motion's animation engine is fetched after hydration to keep the first load light.
const loadFeatures = () => import("@/lib/motion-features").then((m) => m.default);

export function Providers({ children }: { children: ReactNode }) {
  // The cart is restored from localStorage after hydration to avoid SSR mismatches.
  useEffect(() => {
    useCart.persist.rehydrate();
  }, []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <MotionProvider>{children}</MotionProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
