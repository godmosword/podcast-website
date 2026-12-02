import type { Metadata } from "next";
import Link from "next/link";
import { allVehicles, storiesByNewest } from "@/data/content";
import { STORY_FINDER_THEMES } from "@/data/episode-themes";
import { HomeSectionList } from "@/components/home/HomeSectionRenderer";
import type { HomeSectionProps } from "@/components/home/HomeSectionRenderer";
import JsonLd from "@/components/JsonLd";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Icon from "@/components/ui/Icon";
import { podcastSeriesJsonLd } from "@/lib/json-ld";
import { StoriesIndexHeader } from "@/components/stories/StoriesIndexHeader";
import { storiesCatalogSummary } from "@/lib/stories-geo";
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
    alternates: { canonical: "/stories" },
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
    latestPriority: true,
  };

  return (
    <div className={styles.page}>
      <main className={styles.main} data-deferred-brand-font="stories">
        <JsonLd data={podcastSeriesJsonLd()} />
        {/* 最新一集在第一屏：回訪的家長與孩子不用先捲過看過的品牌大圖。
            大圖移到列表之後，改成捲到才載入。 */}
        <StoriesIndexHeader lede={lede} titleClassName={styles.title} />
        <HomeSectionList props={sectionProps} />
        {/* 放在列表之後，避免把第一屏的「立即看故事」往下推。 */}
        <nav className={styles.catalogLinks} aria-label="繼續找故事">
          <Link href="/topic">
            依主題找故事
            <Icon name="arrow-right" size={16} className="icon-trail" />
          </Link>
          <Link href="/about#parent-faq-heading">
            給家長的共聽指南
            <Icon name="arrow-right" size={16} className="icon-trail" />
          </Link>
        </nav>
        <div className={styles.brandHero}>
          <SiteHeader deferred />
        </div>
        <SiteFooter layout="home" />
      </main>
    </div>
  );
}
