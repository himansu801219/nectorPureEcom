"use client";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isTouch = () =>
  typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);

export const isFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Decides whether the live 3D scene should run. Falls back to the static
 * poster for: reduced motion, Data Saver, no WebGL2, or low-end phones.
 * `?3d=0` / `?3d=1` in the URL force either mode for testing.
 */
export function shouldUse3D(): { ok: boolean; reason: string } {
  if (typeof window === "undefined") return { ok: false, reason: "ssr" };
  const force = new URLSearchParams(window.location.search).get("3d");
  if (force === "0") return { ok: false, reason: "forced-off" };
  if (prefersReducedMotion() && force !== "1") return { ok: false, reason: "reduced-motion" };

  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData && force !== "1") return { ok: false, reason: "save-data" };

  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || isTouch();
  const cores = navigator.hardwareConcurrency || 8;
  if (mobile && cores <= 4 && force !== "1") return { ok: false, reason: "low-end-device" };
  // Chrome on Android reports RAM in GB (rounded down: 0.5, 1, 2, 4, 8). Budget phones with
  // 3 GB report 2 and run out of memory or overheat with the 3D scene, so they get the poster.
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory < (mobile ? 4 : 2) && force !== "1") return { ok: false, reason: "low-memory" };

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return { ok: false, reason: "no-webgl2" };
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return { ok: false, reason: "no-webgl2" };
  }
  return { ok: true, reason: mobile ? "mobile" : "desktop" };
}
