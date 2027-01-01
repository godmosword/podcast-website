import { Suspense } from "react";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import LandingScrollView from "@/components/landing/LandingScrollView";
import LandingSegment from "@/components/landing/LandingSegment";
import DuduCompanion from "@/components/landing/DuduCompanion";
import LandingEntryFocus from "@/components/landing/LandingEntryFocus";
import LandingBedtimeLayer from "@/components/landing/LandingBedtimeLayer";
import { DUDU_EMOTION_BY_SEGMENT } from "@/data/dudu-emotions";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { homeSiteIntro } from "@/lib/geo/home-geo";
import { resolveLandingSegments, type ResolvedLandingSegment } from "@/lib/landing/landing-query";
import { podcastSeriesJsonLd } from "@/lib/geo/json-ld";
import scrollStyles from "./LandingScrollView.module.css";

type LandingHubProps = {
  /** 隱藏的 h1。 */
  heading?: string;
  /** 首段 sr-only 網站導言。 */
  siteIntro?: string;
  /** 由上到下的段落；CTA 連結由資料決定，英文頁要傳 `/en` 的連結。 */
  segments?: ResolvedLandingSegment[];
  /** 節目的結構化資料。 */
  seriesJsonLd?: ReturnType<typeof podcastSeriesJsonLd>;
  i18n?: I18n;
};

/** 首頁。不傳參數就是中文首頁；英文首頁由 `/en` 傳入自己的段落與文案。 */
export default function LandingHub({
  heading = "車車遊樂園：親子故事與手作",
  siteIntro = homeSiteIntro(),
  segments = resolveLandingSegments(),
  seriesJsonLd = podcastSeriesJsonLd(),
  i18n = zhI18n,
}: LandingHubProps = {}) {
  const duduItems = segments.map((s) => ({
    anchorId: s.anchorId,
    emotion: DUDU_EMOTION_BY_SEGMENT[s.id],
  }));

  return (
    <>
      <h1 className="sr-only">{heading}</h1>
      <JsonLd data={seriesJsonLd} />
      <LandingEntryFocus />
      <LandingScrollView className={scrollStyles.root}>
        <LandingBedtimeLayer
          segmentEffects={segments.map((segment) => ({
            anchorId: segment.anchorId,
            hideMoon: Boolean(segment.hideBedtimeMoon),
            veil: segment.bedtimeVeil,
          }))}
        />

        {/* 選擇性 hydration：首段之外的段與嘟嘟各包一層 Suspense。
            SSR HTML 一字不變（內容已在頁面裡，fallback 永遠不會顯示），差別是
            React 會把每個邊界排成獨立 task 來 hydrate，而不是整棵樹一次做完——
            6× CPU 下那一次做完是 178ms 的單一長任務。 */}
        {segments.map((segment, index) => {
          const node = (
            <LandingSegment
              key={segment.id}
              segment={segment}
              index={index}
              siteIntro={index === 0 ? siteIntro : undefined}
              nextAnchorId={
                segments[index + 1]?.anchorId ?? segments[0]!.anchorId
              }
              loopToFirst={index === segments.length - 1}
            />
          );
          return index === 0 ? (
            node
          ) : (
            <Suspense key={segment.id} fallback={null}>
              {node}
            </Suspense>
          );
        })}

        <Suspense fallback={null}>
          <DuduCompanion items={duduItems} />
        </Suspense>
        <div
          id="site-footer"
          className={scrollStyles.footerPanel}
          data-landing-footer=""
        >
          <SiteFooter layout="home" i18n={i18n} />
        </div>
      </LandingScrollView>
    </>
  );
}
