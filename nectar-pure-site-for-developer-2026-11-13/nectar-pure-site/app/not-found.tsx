import Image from "next/image";
import pack from "@/public/product/pack-front.png";
import { ButtonLink } from "@/components/ui/Button";
import { notFound } from "@/content/site-copy";

export default function NotFound() {
  return (
    <section className="surface-forest grain relative grid min-h-[100svh] place-items-center overflow-hidden pb-16 pt-[calc(var(--header-h)+2rem)]">
      <div className="container-x grid items-center gap-10 md:grid-cols-2">
        <div className="text-center md:text-left">
          <p className="font-display text-[clamp(5rem,4rem+8vw,10rem)] font-extrabold leading-none text-white/15">404</p>
          <h1 className="mt-2 text-title text-white md:text-display">{notFound.title}</h1>
          <p className="mt-4 text-lead text-white/80">{notFound.body}</p>
          <ButtonLink href="/" variant="primary" size="lg" className="mt-8">{notFound.cta}</ButtonLink>
        </div>
        <div className="relative mx-auto w-[min(56vw,300px)] rotate-6">
          <div aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-pure-green/30 blur-3xl" />
          <Image src={pack} alt="Nectar Pure All-in-1 Masala pouch" sizes="300px" className="h-auto w-full drop-shadow-[0_40px_40px_rgb(0_0_0/0.35)] motion-safe:animate-[pouch-float_6s_ease-in-out_infinite]" />
        </div>
      </div>
    </section>
  );
}
