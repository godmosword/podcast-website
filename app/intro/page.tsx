import type { Metadata } from "next";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import { redirect } from "next/navigation";
import HeroWorld from "@/components/landing/hero-world/HeroWorld";
import { INTRO_PORTAL_ENABLED } from "@/lib/landing/intro-gate";

const INTRO_DESCRIPTION = "故事，就從這裡出發。跟小紅一起走進車車遊樂園。";

export const metadata: Metadata = {
  title: "走進車車遊樂園",
  description: INTRO_DESCRIPTION,
  alternates: { canonical: "/intro" },
  robots: { index: false, follow: true },
  ...pageSocialMetadata({
    title: "走進車車遊樂園",
    description: INTRO_DESCRIPTION,
    url: "/intro",
    type: "website",
  }),
};

export default function IntroPage() {
  if (!INTRO_PORTAL_ENABLED) {
    redirect("/");
  }
  return <main data-intro-root><HeroWorld /></main>;
}
