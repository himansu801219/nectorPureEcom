"use client";
import { Icon } from "./Icon";
import { LIMITS } from "@/lib/products";

export function QuantityStepper({
  value,
  onChange,
  label = "Quantity",
  size = "md",
  min = 1,
  step = 1,
  max = 4,
}: {
  value: number;
  onChange: (n: number) => void;
  label?: string;
  size?: "sm" | "md";
  min?: number;
  step?: number;
  max?: number;
}) {
  const btn =
    size === "sm"
      ? "size-11 md:size-9"
      : "size-12";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-full bg-white ring-1 ring-ink/10">
      <button
        type="button"
        className={`${btn} grid place-items-center rounded-full text-forest transition hover:bg-leaf active:scale-90 disabled:opacity-35`}
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Icon name="minus" size={18} />
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-display text-lg font-bold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        className={`${btn} grid place-items-center rounded-full text-forest transition hover:bg-leaf active:scale-90 disabled:opacity-35`}
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
