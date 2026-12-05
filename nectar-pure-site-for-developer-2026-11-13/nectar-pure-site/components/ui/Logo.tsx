import Image from "next/image";
import logo from "@/public/brand/logo.png";

/** The oval Nectar Pure logo. `onDark` puts it on a white oval so it reads on green. */
export function Logo({ className = "", onDark = false, priority = false }: { className?: string; onDark?: boolean; priority?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center ${onDark ? "rounded-[50%] bg-white px-3 py-1.5 shadow-soft" : ""} ${className}`}
    >
      <Image
        src={logo}
        alt="Nectar Pure — Taste of Purity"
        sizes="(min-width: 768px) 160px, 128px"
        className="h-auto w-full"
        priority={priority}
      />
    </span>
  );
}
