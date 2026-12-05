"use client";
import { useLayoutEffect, useRef } from "react";
import { attachAnchor, useScene, type AnchorState } from "@/lib/pouch-store";
import { WebGLFallback } from "./WebGLFallback";

/** Pouch aspect ratio measured from pack-front.png (643 × 944). */
export const POUCH_ASPECT = "643 / 944";

/**
 * Marks where the pouch sits in a section. The 3D canvas flies the pouch to the
 * most visible anchor; until then (or without WebGL) the static image shows here.
 */
export function PouchAnchor({
  id,
  initial,
  className = "",
  priority = false,
  alt = "",
  sizes,
  float = true,
}: {
  id: string;
  initial?: Partial<AnchorState>;
  className?: string;
  priority?: boolean;
  alt?: string;
  sizes?: string;
  float?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mode = useScene((s) => s.mode);

  useLayoutEffect(() => {
    attachAnchor(id, ref.current, initial);
    return () => attachAnchor(id, null);
    // `initial` only seeds the state on first registration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    // Aspect ratio lives in a class (not inline style) so GSAP style resets can't remove it.
    <div ref={ref} data-pouch-anchor={id} className={`relative aspect-[643/944] ${className}`}>
      <WebGLFallback hidden={mode === "3d"} priority={priority} alt={alt} sizes={sizes} float={float} />
    </div>
  );
}
