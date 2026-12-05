import type { Metadata } from "next";
import { InnerPage, PolicyBody } from "@/components/layout/InnerPage";
import { privacyPolicy as policy } from "@/content/policies";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: policy.intro,
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return (
    <InnerPage eyebrow="Policies" title={policy.title} intro={policy.intro}>
      <PolicyBody sections={policy.sections} updated={policy.updated} />
    </InnerPage>
  );
}
