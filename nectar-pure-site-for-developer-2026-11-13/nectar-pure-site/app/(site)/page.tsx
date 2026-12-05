import type { Metadata } from "next";
import { Preloader } from "@/components/motion/Preloader";
import { SceneLoader } from "@/components/three/SceneLoader";
import { Hero } from "@/components/sections/Hero";
import { Problem } from "@/components/sections/Problem";
import { Solution } from "@/components/sections/Solution";
import { Inside } from "@/components/sections/Inside";
import { Dishes } from "@/components/sections/Dishes";
import { Process } from "@/components/sections/Process";
import { Why } from "@/components/sections/Why";
import { Reviews } from "@/components/sections/Reviews";
import { Buy } from "@/components/sections/Buy";
import { Faq } from "@/components/sections/Faq";
import { StickyBuyBar } from "@/components/ui/StickyBuyBar";
import { ProductJsonLd } from "@/components/JsonLd";
import { getPublicInventory } from "@/lib/inventory";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const inventory = await getPublicInventory();

  return (
    <>
      <Preloader />
      <SceneLoader />
      <Hero inventory={inventory} />
      <Problem />
      <Solution />
      <Inside />
      <Dishes />
      <Process />
      <Why />
      <Reviews />
      <Buy initialInventory={inventory} />
      <Faq />
      <StickyBuyBar inventory={inventory} />
      <ProductJsonLd />
    </>
  );
}
