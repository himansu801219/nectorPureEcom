import type { Metadata } from "next";
import { TrackClient } from "./TrackClient";
import { track } from "@/content/site-copy";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your Nectar Pure order with your order ID and mobile number.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-2xl">
        <h1 className="text-display">{track.title}</h1>
        <p className="mt-3 text-lead text-ink/75">{track.intro}</p>
        <TrackClient />
      </div>
    </section>
  );
}
