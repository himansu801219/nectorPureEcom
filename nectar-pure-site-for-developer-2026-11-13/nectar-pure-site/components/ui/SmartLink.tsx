"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentPropsWithoutRef } from "react";
import { scrollToId } from "@/lib/scroll";

/** Link that smooth-scrolls to "/#section" targets when already on the home page. */
export function SmartLink({ href, onClick, ...rest }: ComponentPropsWithoutRef<typeof Link> & { href: string }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        const m = /^\/#([\w-]+)$/.exec(href);
        if (m && pathname === "/" && document.getElementById(m[1])) {
          e.preventDefault();
          history.replaceState(null, "", `#${m[1]}`);
          scrollToId(m[1]);
        }
      }}
      {...rest}
    />
  );
}
