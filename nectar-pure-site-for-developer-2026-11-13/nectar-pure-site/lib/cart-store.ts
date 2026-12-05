"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { cleanPouches, getPack } from "./products";

type CartState = {
  /** Number of 250 g pouches. Pricing turns these into the best 500 g / 1 kg bundles. */
  pouches: number;
  open: boolean;
  /** Bumped on every add so the header icon can animate. */
  pulse: number;
  /** Screen rect the "fly to cart" pouch should start from. */
  flyFrom: { x: number; y: number; w: number; h: number; id: number } | null;
  add: (pouches: number, from?: DOMRect | null) => void;
  setPouches: (pouches: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

/** Reads a saved cart, including the older format that stored pack lines. */
function restore(saved: unknown): number {
  const s = saved as { pouches?: unknown; lines?: unknown } | null | undefined;
  if (!s) return 0;
  if (typeof s.pouches === "number") return cleanPouches(s.pouches);
  if (!Array.isArray(s.lines)) return 0;
  let n = 0;
  for (const l of s.lines as { packId?: unknown; qty?: unknown }[]) {
    const pack = typeof l?.packId === "string" ? getPack(l.packId) : undefined;
    if (pack && typeof l.qty === "number") n += pack.packs * Math.max(0, Math.floor(l.qty));
  }
  return cleanPouches(n);
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      pouches: 0,
      open: false,
      pulse: 0,
      flyFrom: null,
      add: (pouches, from) =>
        set((s) => ({
          pouches: cleanPouches(s.pouches + pouches),
          pulse: s.pulse + 1,
          flyFrom: from ? { x: from.x, y: from.y, w: from.width, h: from.height, id: Date.now() } : null,
        })),
      setPouches: (pouches) => set({ pouches: cleanPouches(pouches) }),
      clear: () => set({ pouches: 0 }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: "np-cart",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ pouches: s.pouches }),
      merge: (persisted, current) => ({ ...current, pouches: restore(persisted) }),
      migrate: (persisted) => ({ pouches: restore(persisted) }),
      skipHydration: true,
    },
  ),
);
