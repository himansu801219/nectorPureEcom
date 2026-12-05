import type { Metadata } from "next";
import { InnerPage, PolicyBody } from "@/components/layout/InnerPage";
import { shippingPolicy as policy } from "@/content/policies";

export const metadata: Metadata = {
  title: "Shipping policy",
  description: policy.intro,
  alternates: { canonical: "/shipping-policy" },
};

export default function Page() {
  return (
    <InnerPage eyebrow="Policies" title={policy.title} intro={policy.intro}>
      <PolicyBody sections={policy.sections} updated={policy.updated} />
    </InnerPage>
  );
}
