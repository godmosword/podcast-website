import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSiteEdition } from "@/lib/site-edition";
import EngagementMetricsPanel from "@/components/studio/EngagementMetricsPanel";
import IllustrationQueuePanel from "@/components/studio/IllustrationQueuePanel";
import PlatformStudioCard from "@/components/studio/PlatformStudioCard";
import { studioPlatforms } from "@/lib/studio/platforms";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "節目數據中心",
  description: "車車遊樂園製作團隊用的各平台後台分析入口。",
  robots: {
    index: false,
    follow: false,
  },
};

export default function StudioPage() {
  if (getSiteEdition() === "official") notFound();
  const platforms = studioPlatforms();

  return (
    <main className={styles.main}>
      <Link href="/" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
      </Link>

      <h1 className={styles.title}>節目數據中心</h1>
      <p className={styles.subtitle}>
        製作團隊專用：平台捷徑、本機互動量測，與待生圖佇列。
      </p>

      <section className={styles.section} aria-labelledby="studio-search-heading">
        <h2 id="studio-search-heading" className={styles.sectionHeading}>SEO／GEO 決策儀表板</h2>
        <p className={styles.sectionLead}>追蹤搜尋成效與 AI 引用，決定先改哪些頁面。</p>
        <Link href="/studio/search" className={styles.searchLink}>開啟決策儀表板</Link>
      </section>

      <EngagementMetricsPanel />

      <IllustrationQueuePanel />

      <section className={styles.section} aria-labelledby="studio-platforms-heading">
        <h2 id="studio-platforms-heading" className={styles.sectionHeading}>
          平台後台捷徑
        </h2>
        <p className={styles.sectionLead}>
          登入各平台後台查看完整報表。Spotify 與 Apple 優先對齊訂閱成長主戰場。
        </p>
        <div className={styles.grid}>
          {platforms.map((platform) => (
            <PlatformStudioCard key={platform.id} platform={platform} />
          ))}
        </div>
      </section>

      <p className={styles.footerNote}>© 車車遊樂園 · 製作後台</p>
    </main>
  );
}
