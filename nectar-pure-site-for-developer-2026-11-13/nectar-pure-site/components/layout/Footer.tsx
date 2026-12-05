import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { company, footer } from "@/content/site-copy";
import { whatsappLink } from "@/lib/site";

export function Footer() {
  const socials = (Object.entries(company.social) as [IconName, string][]).filter(([, url]) => /^https:\/\//.test(url));
  const year = new Date().getFullYear();

  return (
    <footer className="relative isolate overflow-hidden bg-forest-deep text-white" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="container-x grid gap-12 pb-10 pt-16 md:grid-cols-12 md:pt-24">
        <div className="md:col-span-4">
          <Logo onDark className="w-40" />
          <p className="mt-5 font-script text-2xl text-white">{company.tagline}</p>
          <p lang="hi" className="font-hindi text-lg text-leaf">{company.taglineHindi}</p>
          <p className="mt-4 max-w-xs text-white/80">{footer.blurb}</p>
          <div className="mt-6 flex gap-2">
            {socials.map(([name, url]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Nectar Pure on ${name}`}
                className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-pure-green"
              >
                <Icon name={name} />
              </a>
            ))}
            <a
              href={whatsappLink("Hi Nectar Pure!")}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Nectar Pure on WhatsApp"
              className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-pure-green"
            >
              <Icon name="whatsapp" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:gap-8 md:col-span-4 md:contents">
          <nav aria-label="Quick links" className="md:col-span-2">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-leaf">Shop</h2>
            <ul className="mt-4 space-y-1">
              {footer.quickLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-11 items-center text-white/85 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Policies" className="md:col-span-2">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-leaf">Policies</h2>
            <ul className="mt-4 space-y-1">
              {footer.policyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-11 items-center text-white/85 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="md:col-span-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-leaf">Contact</h2>
          <ul className="mt-4 space-y-3 text-white/85">
            <li className="flex gap-3">
              <Icon name="mail" className="mt-0.5 shrink-0" />
              <a href={`mailto:${company.email}`} className="break-all hover:text-white">{company.email}</a>
            </li>
            <li className="flex gap-3">
              <Icon name="whatsapp" className="mt-0.5 shrink-0" />
              <a href={whatsappLink("Hi Nectar Pure! I'd like to order All-in-1 Masala.")} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {company.whatsapp} <span className="text-white/70">(orders &amp; support)</span>
              </a>
            </li>
            <li className="flex gap-3">
              <Icon name="pin" className="mt-0.5 shrink-0" />
              <address className="not-italic">
                {company.legalName}
                <br />
                {company.address}
              </address>
            </li>
          </ul>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <span className="rounded-lg bg-white px-2 py-1 font-display text-sm font-extrabold italic text-forest">fssai</span>
            <dl className="space-y-1.5 text-sm">
              <div>
                <dt className="text-white/70">Manufactured by {company.manufacturer.name}</dt>
                <dd>Lic. No. <span className="font-semibold tabular-nums">{company.manufacturer.fssai}</span></dd>
              </div>
              <div>
                <dt className="text-white/70">Marketed &amp; packed by {company.marketer.name}</dt>
                <dd>Lic. No. <span className="font-semibold tabular-nums">{company.marketer.fssai}</span></dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-start justify-between gap-2 py-6 text-sm text-white/70 md:flex-row md:items-center">
          <p>© {year} {footer.copyright}. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span className="veg-mark" aria-hidden="true" /> 100% vegetarian · From Purnea, Bihar
          </p>
        </div>
      </div>

      {/* Bot trap: visually invisible and hidden from screen readers. Automated scrapers that disregard robots.txt will follow it and have their IP banned. */}
      <div
        style={{
          position: "absolute",
          width: "1px",
          height: "1px",
          padding: 0,
          margin: "-1px",
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
        aria-hidden="true"
      >
        <a href="/api/bot-trap" rel="nofollow" tabIndex={-1}>
          Do not follow this link
        </a>
      </div>
    </footer>
  );
}
