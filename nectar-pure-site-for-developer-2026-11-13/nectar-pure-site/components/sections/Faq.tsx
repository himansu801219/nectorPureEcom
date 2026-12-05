"use client";
import { useId, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { faq } from "@/content/site-copy";

function Item({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <li className="border-b border-ink/10">
      <h3>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className="flex min-h-16 w-full items-center justify-between gap-6 py-4 text-left font-display text-lg font-bold text-ink md:text-xl"
        >
          {q}
          <span className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-300 ${open ? "bg-forest text-white" : "bg-leaf text-forest"}`}>
            <m.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="grid">
              <Icon name="plus" size={18} />
            </m.span>
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={`${id}-a`}
            role="region"
            aria-labelledby={`${id}-q`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-6 pr-12 text-ink/80">{a}</p>
          </m.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" aria-labelledby="faq-title" className="section-pad bg-white">
      <div className="container-x grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <Eyebrow className="text-forest">{faq.eyebrow}</Eyebrow>
          <h2 id="faq-title" data-split className="mt-4 text-display text-ink">{faq.title}</h2>
        </div>
        <ul className="border-t border-ink/10 md:col-span-8">
          {faq.items.map((it, i) => (
            <Item key={it.q} {...it} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
          ))}
        </ul>
      </div>
    </section>
  );
}
