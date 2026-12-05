"use client";
// Shared state between the DOM sections and the single fixed 3D canvas.
//
// Each section places a <PouchAnchor id="…"> where the pouch should sit. The
// canvas reads the anchors' screen rectangles every frame and flies the 3D
// pouch to whichever anchor is most in view, so layout stays responsive and
// the static fallback image lives in exactly the same spot. Sections drive the
// per-anchor values below with GSAP ScrollTriggers.
import { create } from "zustand";

export type AnchorState = {
  /** 0–1: how strongly this anchor claims the pouch (tweened by sections). */
  presence: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Continuous slow turntable spin (radians per second). */
  spin: number;
  /** Idle float + cursor tilt amount (hero). */
  idle: number;
  /** 0–1 top seal tear. */
  open: number;
  /** 0–1 particle burst / orbit. */
  burst: number;
  /** 0–1 share of drifting particles to show. */
  particles: number;
};

type Anchor = { el: HTMLElement | null; state: AnchorState };

const defaults = (): AnchorState => ({
  presence: 1,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  spin: 0,
  idle: 0,
  open: 0,
  burst: 0,
  particles: 0,
});

export const anchors = new Map<string, Anchor>();

/** Returns (creating if needed) the mutable state object for an anchor. */
export function anchorState(id: string, initial?: Partial<AnchorState>): AnchorState {
  let a = anchors.get(id);
  if (!a) {
    a = { el: null, state: { ...defaults(), ...initial } };
    anchors.set(id, a);
  }
  return a.state;
}

export function attachAnchor(id: string, el: HTMLElement | null, initial?: Partial<AnchorState>) {
  anchorState(id, initial);
  anchors.get(id)!.el = el;
}

/** Pointer in normalised device coords, plus device tilt on mobile. */
export const pointer = { x: 0, y: 0 };

type SceneMode = "pending" | "3d" | "fallback";
export const useScene = create<{ mode: SceneMode; setMode: (m: SceneMode) => void }>((set) => ({
  mode: "pending",
  setMode: (mode) => set({ mode }),
}));

/** The ten spice jars: level (0–1) is how hard the section's timeline is shaking them. */
export const boxes = { active: false, level: 0 };

/** The solution section: `p` (0–1) is how far the spices' collision story has played. */
export const solution = { active: false, p: 0 };

/** Wakes the render loop after it has gone idle (set by the canvas). */
export const wake = { fn: () => {} };
