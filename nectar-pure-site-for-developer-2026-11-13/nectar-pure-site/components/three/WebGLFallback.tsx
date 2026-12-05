"use client";
import { useState } from "react";
import Image from "next/image";
import pack from "@/public/product/pack-front.png";
import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Static, premium-looking pouch used before the 3D scene is ready and whenever
 * 3D is unavailable (no WebGL2, reduced motion, Data Saver, low-end phone).
 * Shows a shimmering pouch skeleton while the asset is downloading over slow internet.
 */
export function WebGLFallback({
  hidden,
  priority = false,
  alt = "",
  sizes = "(min-width: 1024px) 380px, 62vw",
  float = true,
}: {
  hidden: boolean;
  priority?: boolean;
  alt?: string;
  sizes?: string;
  float?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className="absolute inset-0 transition-opacity duration-700 ease-out-soft"
      style={{ opacity: hidden ? 0 : 1 }}
      data-preload={priority ? "" : undefined}
    >
      {/* Pouch skeleton visible while image is downloading on slow internet */}
      {!loaded && !hidden && (
        <div className="absolute inset-0 z-0 flex items-center justify-center p-2">
          <Skeleton dark variant="pouch" className="h-full w-full opacity-60" />
        </div>
      )}

      <div className={`relative z-10 h-full w-full ${float ? "motion-safe:animate-[pouch-float_6s_ease-in-out_infinite]" : ""}`}>
        <Image
          src={pack}
          alt={alt}
          fill
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          loading={priority ? "eager" : "lazy"}
          sizes={sizes}
          quality={85}
          onLoad={() => setLoaded(true)}
          className={`object-contain drop-shadow-[0_40px_40px_rgb(18_58_32/0.45)] transition-opacity duration-500 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
      <div aria-hidden="true" className="floor-shadow absolute -bottom-[6%] left-1/2 h-[9%] w-[80%] -translate-x-1/2" />
    </div>
  );
}
