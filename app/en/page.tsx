import type { Metadata } from "next";
import LandingHub from "@/components/landing/LandingHub";
import { englishSeriesJsonLd } from "@/data/en/json-ld";
import { pairedAlternates } from "@/data/en/output";
import { EN_HOME, EN_HOME_SEGMENTS } from "@/data/en/site";
import { enI18n } from "@/lib/i18n/en-i18n";
import { localePath } from "@/lib/i18n/locale";
import { resolveLandingSegments, type ResolvedLandingSegment } from "@/lib/landing/landing-query";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: { absolute: EN_HOME.title },
  description: EN_HOME.description,
  alternates: pairedAlternates("/en", "/"),
  ...pageSocialMetadata({
    title: EN_HOME.title,
    description: EN_HOME.description,
    url: "/en",
    type: "website",
    locale: "en",
  }),
};

/** 版位、圖與連結沿用中文首頁，文字換成英文；沒有英文文案的段落不出現。 */
function englishSegments(): ResolvedLandingSegment[] {
  return resolveLandingSegments().flatMap((segment) => {
    const copy = EN_HOME_SEGMENTS[segment.id];
    if (!copy) return [];
    return [
      {
        ...segment,
        title: copy.title,
        subtitle: copy.subtitle,
        navLabel: copy.navLabel,
        cta: { label: copy.cta, href: localePath("en", segment.cta.href) },
        // 首頁不顯示這份清單；留著會把中文標題帶進頁面資料。
        items: [],
        play: undefined,
      },
    ];
  });
}

export default function EnglishHomePage() {
  return (
    <main className={styles.main} data-landing-root data-deferred-brand-font="landing">
      <LandingHub
        heading={EN_HOME.heading}
        siteIntro={EN_HOME.siteIntro}
        segments={englishSegments()}
        seriesJsonLd={englishSeriesJsonLd()}
        i18n={enI18n}
      />
    </main>
  );
}
