import type { Metadata } from "next";
import Image from "next/image";
import pack from "@/public/product/pack-front.png";
import { InnerPage } from "@/components/layout/InnerPage";
import { ButtonLink } from "@/components/ui/Button";
import { about, company } from "@/content/site-copy";

export const metadata: Metadata = {
  title: "About us",
  description: "The story behind Nectar Pure and our Taste of Purity promise.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InnerPage eyebrow="Our story" title={about.title}>
      <div className="grid items-center gap-12 md:grid-cols-12">
        <div className="space-y-5 md:col-span-7">
          {about.story.map((p, i) => (
            <p key={i} data-reveal className="text-lead text-ink/85">{p}</p>
          ))}
          <div data-reveal className="rounded-[var(--radius-card)] bg-white p-6 shadow-soft ring-1 ring-ink/5 md:p-8">
            <h2 className="text-2xl text-forest">{about.promiseTitle}</h2>
            <p className="mt-3 text-ink/80">{about.promise}</p>
            <p className="mt-4 font-script text-2xl text-purity-red">{company.tagline}</p>
            <p lang="hi" className="font-hindi text-lg text-forest">{company.taglineHindi}</p>
          </div>
          <p data-reveal className="text-sm text-ink/70">{about.legal} {company.address}. FSSAI Lic. No. {company.marketer.fssai}.</p>
          <ButtonLink href="/#buy" variant="primary" size="lg" full>Shop All-in-1 Masala</ButtonLink>
        </div>
        {/* On tablets the 5-column cell is narrower than 340px, so the pack fills the cell instead of sticking out. */}
        <div className="relative mx-auto w-[min(70vw,340px)] md:col-span-5 md:w-full md:max-w-[340px]">
          <div aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-leaf blur-2xl" />
          <Image src={pack} alt="Nectar Pure All-in-1 Masala pouch" sizes="340px" className="h-auto w-full drop-shadow-[0_30px_30px_rgb(18_58_32/0.35)]" />
        </div>
      </div>
    </InnerPage>
  );
}
