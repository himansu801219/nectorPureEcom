import type { Metadata } from "next";
import { InnerPage, PolicyBody } from "@/components/layout/InnerPage";
import { terms as policy } from "@/content/policies";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description: policy.intro,
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return (
    <InnerPage eyebrow="Policies" title={policy.title} intro={policy.intro}>
      <PolicyBody sections={policy.sections} updated={policy.updated} />
    </InnerPage>
  );
}
