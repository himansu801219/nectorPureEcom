// Small building blocks shared by the admin pages (server components).
import type { ReactNode } from "react";
import Link from "next/link";
import type { FulfilmentStatus, PaymentStatus } from "@/lib/orders";
import { FULFILMENT_LABEL, FULFILMENT_TONE, PAYMENT_LABEL, PAYMENT_TONE } from "@/lib/admin/format";

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink/70">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 md:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="font-display text-base font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, href, tone = "plain" }: { label: string; value: ReactNode; hint?: ReactNode; href?: string; tone?: "plain" | "alert" | "good" }) {
  const ring = tone === "alert" ? "ring-purity-red/40" : tone === "good" ? "ring-forest/30" : "ring-ink/10";
  const body = (
    <>
      <p className="text-sm font-semibold text-ink/65">{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${tone === "alert" ? "text-purity-red" : "text-ink"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink/65">{hint}</p>}
    </>
  );
  const cls = `block rounded-2xl bg-white p-4 shadow-sm ring-1 ${ring}`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:ring-forest`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-ink/50">no earlier data</span>;
  const up = pct >= 0;
  return (
    <span className={up ? "font-semibold text-forest" : "font-semibold text-purity-red"}>
      {up ? "▲" : "▼"} {Math.abs(pct)}% vs previous period
    </span>
  );
}

const pill = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ring-1";
export const PayBadge = ({ s }: { s: PaymentStatus }) => <span className={`${pill} ${PAYMENT_TONE[s]}`}>{PAYMENT_LABEL[s]}</span>;
export const ShipBadge = ({ s }: { s: FulfilmentStatus }) => <span className={`${pill} ${FULFILMENT_TONE[s]}`}>{FULFILMENT_LABEL[s]}</span>;
export const Tag = ({ children }: { children: ReactNode }) => <span className={`${pill} bg-cream text-ink/80 ring-ink/15`}>{children}</span>;

/** Simple bar chart drawn as SVG on the server (no chart library, nothing to download). */
export function BarChart({ data, money = true }: { data: { label: string; value: number; sub?: string }[]; money?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  const labelEvery = Math.ceil(data.length / 8);
  const fmt = (n: number) => (money ? `₹${n.toLocaleString("en-IN")}` : n.toLocaleString("en-IN"));
  return (
    <figure>
      <svg viewBox="0 0 100 44" preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label="Revenue chart">
        <line x1="0" y1="40" x2="100" y2="40" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => {
          const h = (d.value / max) * 38;
          return (
            <rect key={i} x={i * w + w * 0.15} y={40 - h} width={w * 0.7} height={Math.max(h, d.value > 0 ? 0.6 : 0)} rx="0.4" className="fill-forest">
              <title>{`${d.label}: ${fmt(d.value)}${d.sub ? ` · ${d.sub}` : ""}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="relative mt-1 h-4 text-xs text-ink/60" aria-hidden="true">
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <span key={i} className="absolute whitespace-nowrap" style={{ left: `${i * w}%` }}>
              {d.label}
            </span>
          ) : null,
        )}
      </div>
      <figcaption className="mt-1 text-xs text-ink/60">Highest: {fmt(max)}. Hover or tap a bar for the exact figure.</figcaption>
    </figure>
  );
}

/** Horizontal bars for "top" lists (states, cities, packs). */
export function RankList({ rows, money = true, empty = "No paid orders in this period yet." }: { rows: { name: string; value: number; sub?: string }[]; money?: boolean; empty?: string }) {
  if (!rows.length || rows.every((r) => r.value === 0)) return <p className="text-sm text-ink/60">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex justify-between gap-2 text-sm">
            <span className="truncate font-medium text-ink">{r.name}</span>
            <span className="shrink-0 tabular-nums text-ink/75">
              {money ? `₹${r.value.toLocaleString("en-IN")}` : r.value.toLocaleString("en-IN")}
              {r.sub ? <span className="text-ink/50"> · {r.sub}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-leaf">
            <div className="h-full rounded-full bg-forest" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-white p-6 text-center text-ink/65 ring-1 ring-ink/10">{children}</p>;
}
