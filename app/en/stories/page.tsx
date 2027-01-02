import type { Metadata } from "next";
import { HomeSectionList } from "@/components/home/HomeSectionRenderer";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { StoriesIndexHeader } from "@/components/stories/StoriesIndexHeader";
import { englishStories } from "@/data/en/catalog";
import { englishSeriesJsonLd } from "@/data/en/json-ld";
import { pairedAlternates } from "@/data/en/output";
import { EN_SITE_NAME, EN_STORIES } from "@/data/en/site";
import { enI18n } from "@/lib/i18n/en-i18n";
import { englishThemes, englishVehicles } from "@/lib/i18n/en-stories";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import styles from "../../stories/page.module.css";

export const metadata: Metadata = {
  title: EN_STORIES.title,
  description: EN_STORIES.description,
  alternates: pairedAlternates("/en/stories", "/stories"),
  ...pageSocialMetadata({
    title: `${EN_STORIES.title} · ${EN_SITE_NAME}`,
    description: EN_STORIES.description,
    url: "/en/stories",
    type: "website",
    locale: "en",
  }),
};

export default function EnglishStoriesPage() {
  const stories = englishStories();

  return (
    <div className={styles.page}>
      <main className={styles.main} data-deferred-brand-font="stories">
        <JsonLd data={englishSeriesJsonLd()} />
        <SiteHeader i18n={enI18n} />
        <StoriesIndexHeader
          title={EN_STORIES.title}
          lede={EN_STORIES.lede(stories.length)}
          note={EN_STORIES.note}
          titleClassName={styles.title}
          noteClassName={styles.lede}
        />
        <HomeSectionList
          props={{
            latest: stories[0],
            listStories: stories,
            vehicles: englishVehicles(stories),
            tags: englishThemes(stories),
            i18n: enI18n,
          }}
        />
        <SiteFooter layout="home" i18n={enI18n} />
      </main>
    </div>
  );
}
