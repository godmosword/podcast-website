import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogStories } from "@/data/content";
import { officialReleaseManifest } from "@/lib/official-release";
import { isOfficialEdition } from "@/lib/site-edition";
import { hasFullTranscript } from "@/lib/transcript";
import SearchDashboard from "./SearchDashboard";

export const metadata: Metadata = {
  title: "SEO／GEO 決策儀表板",
  description: "車車遊樂園製作團隊的搜尋與 AI 引用決策紀錄。",
  robots: { index: false, follow: false },
};

export default function StudioSearchPage() {
  if (isOfficialEdition()) notFound();

  const releasedSlugs = new Set(officialReleaseManifest().stories);
  const stories = getCatalogStories().filter((story) => releasedSlugs.has(story.slug));

  return (
    <SearchDashboard
      episodes={stories.length}
      transcripts={stories.filter(hasFullTranscript).length}
      episodeFaqs={stories.filter((story) => story.episodeFaq).length}
    />
  );
}
