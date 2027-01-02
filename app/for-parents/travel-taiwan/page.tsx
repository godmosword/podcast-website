import type { Metadata } from "next";
import { ParentSectionPage } from "@/components/for-parents/ParentSectionPage";
import { parentSection } from "@/lib/parents/parent-sections";

const section = parentSection("parent-travel-taiwan");

export const metadata: Metadata = {
  title: section.label,
  description: section.description,
  alternates: { canonical: section.href },
  robots: { index: false, follow: false },
};

export default function ParentTravelTaiwanPage() {
  return <ParentSectionPage title={section.label} />;
}
