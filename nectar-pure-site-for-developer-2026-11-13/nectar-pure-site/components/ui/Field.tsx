import type { ComponentPropsWithRef, ReactNode } from "react";

const control =
  "mt-1.5 block w-full min-h-12 rounded-xl bg-white px-4 text-base text-ink ring-1 ring-ink/15 transition placeholder:text-ink/55 hover:ring-ink/30 focus:outline-none focus:ring-2 focus:ring-pure-green aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-purity-red";

export function Field({
  label,
  error,
  hint,
  id,
  className = "",
  ...input
}: { label: string; error?: string; hint?: ReactNode; id: string; className?: string } & ComponentPropsWithRef<"input">) {
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={control} {...input} />
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-sm text-forest">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 flex items-center gap-1 text-sm font-medium text-purity-red">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  error,
  id,
  options,
  className = "",
  ...select
}: { label: string; error?: string; id: string; options: readonly string[]; className?: string } & ComponentPropsWithRef<"select">) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className={`${control} appearance-none bg-[length:20px] bg-[right_0.9rem_center] bg-no-repeat pr-10`} style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231E5631' stroke-width='2'><path d='m6 9 6 6 6-6'/></svg>\")" }} {...select}>
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-medium text-purity-red">{error}</p>}
    </div>
  );
}

export const textareaClass = control.replace("min-h-12", "min-h-32 py-3");
