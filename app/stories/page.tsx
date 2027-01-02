import type { Metadata } from "next";
import { allVehicles, storiesByNewest } from "@/data/content";
import { pairedAlternates } from "@/data/en/output";
import { STORY_FINDER_THEMES } from "@/data/episode-themes";
import { HomeSectionList } from "@/components/home/HomeSectionRenderer";
import type { HomeSectionProps } from "@/components/home/HomeSectionRenderer";
import JsonLd from "@/components/site/JsonLd";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { podcastSeriesJsonLd } from "@/lib/geo/json-ld";
import { StoriesIndexHeader } from "@/components/stories/StoriesIndexHeader";
import { storiesCatalogSummary } from "@/lib/geo/stories-geo";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const stories = storiesByNewest();
  const description = storiesCatalogSummary(
    stories,
    STORY_FINDER_THEMES.length,
    allVehicles().length,
  );
  return {
    title: "全部故事",
    description,
    alternates: pairedAlternates("/stories", "/stories"),
    ...pageSocialMetadata({
      title: "全部故事 · 車車遊樂園",
      description,
      url: "/stories",
      type: "website",
    }),
  };
}

export default function StoriesPage() {
  const vehicles = allVehicles();
  const tags = [...STORY_FINDER_THEMES];
  const stories = storiesByNewest();
  const latest = stories[0];
  const lede = storiesCatalogSummary(stories, tags.length, vehicles.length);

  const sectionProps: HomeSectionProps = {
    latest,
    listStories: stories,
    vehicles,
    tags,
  };

  return (
    <div className={styles.page}>
      <main className={styles.main} data-deferred-brand-font="stories">
        <JsonLd data={podcastSeriesJsonLd()} />
        {/* 主圖固定在最上面（使用者要求），是這頁唯一優先下載的大圖。 */}
        <SiteHeader />
        <StoriesIndexHeader lede={lede} titleClassName={styles.title} />
        <HomeSectionList props={sectionProps} />
        <SiteFooter layout="home" />
      </main>
    </div>
  );
}
