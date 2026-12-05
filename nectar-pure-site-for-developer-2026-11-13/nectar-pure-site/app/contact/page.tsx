import type { Metadata } from "next";
import { InnerPage } from "@/components/layout/InnerPage";
import { Icon } from "@/components/ui/Icon";
import { contact, company } from "@/content/site-copy";
import { whatsappLink } from "@/lib/site";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch with Nectar Pure by email or WhatsApp. Order on WhatsApp, ask a question or raise a complaint.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const items = [
    { icon: "mail" as const, label: "Email", value: company.email, href: `mailto:${company.email}` },
    { icon: "whatsapp" as const, label: "WhatsApp (orders & support)", value: company.whatsapp, href: whatsappLink("Hi Nectar Pure!") },
    { icon: "pin" as const, label: "Address", value: `${company.legalName}, ${company.address}` },
    { icon: "shield" as const, label: `${company.grievanceOfficer.designation}: ${company.grievanceOfficer.name}`, value: company.email, href: `mailto:${company.email}?subject=Complaint` },
  ];
  return (
    <InnerPage eyebrow="Say hello" title={contact.title} intro={contact.intro}>
      <div className="grid gap-8 md:grid-cols-12">
        <ul className="space-y-3 md:col-span-5">
          {items.map((it) => (
            <li key={it.label} data-reveal className="flex gap-4 rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-1 ring-ink/5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-leaf text-forest"><Icon name={it.icon} /></span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink/60">{it.label}</p>
                {it.href ? (
                  <a href={it.href} target={it.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="break-words font-semibold text-forest underline-offset-4 hover:underline">
                    {it.value}
                  </a>
                ) : (
                  <p className="break-words font-semibold text-ink">{it.value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="md:col-span-7">
          <ContactForm />
        </div>
      </div>
    </InnerPage>
  );
}
