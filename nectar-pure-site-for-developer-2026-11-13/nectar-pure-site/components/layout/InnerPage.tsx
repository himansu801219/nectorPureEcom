import type { ReactNode } from "react";

/** Shared shell for inner pages: forest header band, light body, fade-in reveals only. */
export function InnerPage({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <>
      <section className="surface-forest grain pb-14 pt-[calc(var(--header-h)+3.5rem)] md:pb-20">
        <div className="container-x max-w-4xl">
          {eyebrow && <p className="oval-label text-leaf">{eyebrow}</p>}
          <h1 data-split className="mt-4 text-display text-white">{title}</h1>
          {intro && <p data-reveal className="mt-4 max-w-2xl text-lead text-white/85">{intro}</p>}
        </div>
      </section>
      <div className="bg-cream py-14 md:py-20">
        <div className="container-x max-w-4xl">{children}</div>
      </div>
    </>
  );
}

/** Policy body: sections of paragraphs and bullet lists. */
export function PolicyBody({ sections, updated }: { sections: { h: string; p?: string[]; ul?: string[] }[]; updated: string }) {
  return (
    <article className="rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-ink/5 md:p-12">
      <p className="text-sm text-ink/60">Last updated: {updated}</p>
      {sections.map((s) => (
        <section key={s.h} data-reveal className="mt-8 first-of-type:mt-6">
          <h2 className="text-2xl text-ink">{s.h}</h2>
          {s.p?.map((t, i) => (
            <p key={i} className="mt-3 leading-relaxed text-ink/80">{t}</p>
          ))}
          {s.ul && (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/80 marker:text-pure-green">
              {s.ul.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
