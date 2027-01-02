import type { Metadata } from "next";
import IntroOverlay from "@/components/landing/IntroOverlay";
import LandingHub from "@/components/landing/LandingHub";
import { pairedAlternates } from "@/data/en/output";
import { HOME_PAGE_META_DESCRIPTION } from "@/lib/geo/home-geo";
import { defaultOgImage } from "@/lib/site-url";
import { INTRO_GATE_INERT_SCRIPT, INTRO_PORTAL_ENABLED } from "@/lib/landing/intro-gate";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "車車遊樂園 · 親子故事與手作",
  description: HOME_PAGE_META_DESCRIPTION,
  alternates: {
    ...pairedAlternates("/", "/"),
    types: { "application/rss+xml": "/feed.xml" },
  },
  openGraph: {
    title: "車車遊樂園",
    description: HOME_PAGE_META_DESCRIPTION,
    url: "/",
    locale: "zh_TW",
    // 子頁面的 openGraph 會整段取代版面預設，沒寫 images 時分享預覽就沒有圖。
    images: [defaultOgImage()],
  },
  twitter: {
    card: "summary_large_image",
    title: "車車遊樂園",
    description: "每天一個車車故事，陪孩子長大。",
    images: [defaultOgImage()],
  },
};

export default function HomePage() {
  return (
    <>
      {/* 3D 開場蓋在 Landing 上，不是導航（ADR-0004）。產品關掉時不掛覆蓋層，
          元件仍留著；Landing 的 HTML／canonical／JSON-LD 一字未改。 */}
      {INTRO_PORTAL_ENABLED ? <IntroOverlay /> : null}
      {/* 延後品牌字型：6× CPU 下首次 Layout 量到 214ms（123 個物件），與
          BeginRemoteFontLoad 綁在同一個 task——就是 globals.css 註解裡那個問題。
          /stories、/story、/adventures 都已掛此旗標，Landing 一直漏掉。 */}
      <main className={styles.main} data-landing-root data-deferred-brand-font="landing">
        <LandingHub />
      </main>
      {/* 必須放在 <main> 之後且是同步的：<head> 執行時 <main> 還不存在，而交給
          React effect 會在首次繪製到 hydration 之間留一個可以 Tab 到覆蓋層背後
          的窗口。產品關掉開場時不必掛這支 script。 */}
      {INTRO_PORTAL_ENABLED ? (
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_INERT_SCRIPT }} />
      ) : null}
    </>
  );
}
