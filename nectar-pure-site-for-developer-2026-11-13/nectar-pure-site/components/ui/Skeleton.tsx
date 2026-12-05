import React from "react";

export type SkeletonProps = {
  className?: string;
  variant?: "text" | "rectangular" | "circular" | "rounded" | "pouch";
  dark?: boolean;
  style?: React.CSSProperties;
} & React.HTMLAttributes<HTMLDivElement>;

/**
 * Base shimmering skeleton placeholder component.
 * Displays during slow network connections or dynamic loading states.
 */
export function Skeleton({
  className = "",
  variant = "rounded",
  dark = false,
  style,
  ...rest
}: SkeletonProps) {
  const variantClasses = {
    text: "h-4 w-full rounded",
    rectangular: "rounded-none",
    rounded: "rounded-xl",
    circular: "rounded-full",
    pouch: "aspect-[643/944] rounded-[2rem]",
  }[variant];

  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer ${dark ? "skeleton-dark" : ""} ${variantClasses} ${className}`}
      style={style}
      {...rest}
    />
  );
}

/**
 * Full Hero Section Loading Skeleton (for slow connections & initial streaming).
 */
export function HeroSkeleton() {
  return (
    <div className="surface-forest relative flex min-h-[90svh] items-center overflow-hidden pb-20 pt-[calc(var(--header-h)+2rem)]">
      <div className="container-x grid w-full items-center gap-8 md:grid-cols-12">
        {/* Left copy */}
        <div className="space-y-6 text-center md:col-span-6 md:text-left">
          <Skeleton dark className="mx-auto h-7 w-36 rounded-full md:mx-0" />
          <div className="space-y-3">
            <Skeleton dark className="h-12 w-full max-w-md md:h-16" />
            <Skeleton dark className="h-12 w-3/4 max-w-sm md:h-16" />
          </div>
          <div className="space-y-2 pt-2">
            <Skeleton dark className="mx-auto h-5 w-5/6 md:mx-0" />
            <Skeleton dark className="mx-auto h-5 w-2/3 md:mx-0" />
          </div>
          <div className="flex justify-center gap-3 pt-2 md:justify-start">
            <Skeleton dark className="h-8 w-32 rounded-full" />
            <Skeleton dark className="h-8 w-28 rounded-full" />
          </div>
          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-center md:justify-start">
            <Skeleton dark className="h-14 w-full rounded-full sm:w-48" />
            <Skeleton dark className="h-14 w-full rounded-full sm:w-40" />
          </div>
        </div>

        {/* Right Pouch placeholder */}
        <div className="relative flex justify-center md:col-span-6">
          <div className="relative aspect-[643/944] w-[min(54vw,280px)] md:w-[min(32vw,400px)]">
            <Skeleton dark variant="pouch" className="h-full w-full" />
            <div className="absolute -bottom-4 left-1/2 h-6 w-3/4 -translate-x-1/2 rounded-full bg-forest-deep/60 blur-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Buy & Bundle Section Skeleton.
 */
export function ProductBuySkeleton() {
  return (
    <section className="bg-cream py-20">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <Skeleton className="mx-auto h-6 w-28 rounded-full" />
          <Skeleton className="mx-auto mt-4 h-10 w-3/4 max-w-md" />
          <Skeleton className="mx-auto mt-2 h-5 w-1/2 max-w-xs" />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Gallery placeholder */}
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="aspect-square w-full rounded-3xl" />
            <div className="flex gap-3">
              <Skeleton className="size-20 rounded-xl" />
              <Skeleton className="size-20 rounded-xl" />
              <Skeleton className="size-20 rounded-xl" />
            </div>
          </div>

          {/* Form & bundle selector placeholder */}
          <div className="space-y-6 lg:col-span-6">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </div>
            <div className="rounded-2xl border border-forest/10 p-6 space-y-4">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Account Page Skeleton.
 */
export function AccountSkeleton() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-2xl space-y-8">
        <div>
          <Skeleton className="h-10 w-56" />
          <Skeleton className="mt-3 h-5 w-4/5 max-w-md" />
        </div>

        {/* User Card Skeleton */}
        <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-48" />
            </div>
            <Skeleton className="h-9 w-20 rounded-lg" />
          </div>
        </div>

        {/* Address Form Skeleton */}
        <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-28" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="sm:col-span-2 space-y-1.5"><Skeleton className="h-4 w-32" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-16" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-16" /><Skeleton className="h-11 w-full rounded-xl" /></div>
          </div>
          <Skeleton className="h-12 w-36 rounded-full" />
        </div>
      </div>
    </section>
  );
}

/**
 * Checkout Page Skeleton.
 */
export function CheckoutSkeleton() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+2rem)]">
      <div className="container-x max-w-5xl">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="mt-2 h-5 w-64" />

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Shipping Form Left Column */}
          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-5 lg:col-span-7">
            <Skeleton className="h-6 w-36" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="space-y-1.5"><Skeleton className="h-4 w-28" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="sm:col-span-2 space-y-1.5"><Skeleton className="h-4 w-32" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="space-y-1.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="space-y-1.5"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="space-y-1.5"><Skeleton className="h-4 w-16" /><Skeleton className="h-11 w-full rounded-xl" /></div>
              <div className="space-y-1.5"><Skeleton className="h-4 w-16" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            </div>
          </div>

          {/* Order Summary Right Column */}
          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-5 lg:col-span-5">
            <Skeleton className="h-6 w-32" />
            <div className="flex items-center gap-4 border-b border-forest/10 pb-4">
              <Skeleton className="size-16 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
            <div className="space-y-3 border-b border-forest/10 pb-4">
              <div className="flex justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-16" /></div>
              <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-16" /></div>
              <div className="flex justify-between font-bold"><Skeleton className="h-6 w-16" /><Skeleton className="h-6 w-24" /></div>
            </div>
            <Skeleton className="h-14 w-full rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Order Tracking Skeleton.
 */
export function TrackSkeleton() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-2xl space-y-6">
        <Skeleton className="h-10 w-60" />
        <Skeleton className="h-5 w-4/5" />
        <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            <div className="space-y-1.5"><Skeleton className="h-4 w-28" /><Skeleton className="h-11 w-full rounded-xl" /></div>
          </div>
          <Skeleton className="h-12 w-32 rounded-full" />
        </div>
      </div>
    </section>
  );
}

/**
 * Admin Panel Loading Skeleton.
 */
export function AdminSkeleton() {
  return (
    <div className="min-h-screen bg-cream pb-16 pt-[calc(var(--header-h)+1.5rem)]">
      <div className="container-x space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-28 rounded-lg" />
        </div>

        {/* 4 Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>

        {/* Table placeholder */}
        <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-4">
          <div className="flex justify-between">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-9 w-48 rounded-lg" />
          </div>
          <div className="space-y-3 pt-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
