import Link from "next/link";
import type { Story } from "@/data/content";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { localePath } from "@/lib/i18n/locale";
import { formatDate, storyCoverPath } from "@/lib/story/story-utils";
import StoryCoverMorph from "@/components/story/StoryCoverMorph";
import StoryProgressBadge from "@/components/story/StoryProgressBadge";
import { STORIES_CATALOG_COVER_SIZES } from "@/lib/story/stories-view";
import StoryImage from "./StoryImage";
import { TagChip } from "./Chip";
import StoryAge from "./StoryAge";
import Icon from "../ui/Icon";
import { storyDisplayTitle } from "@/lib/story/story-title";
import { StoryTitleText } from "@/components/story/StoryTitleText";
import { isCoverOnlyStory } from "@/lib/story/story-format";
import CoverOnlyTag from "@/components/story/CoverOnlyTag";
import styles from "./StoryCard.module.css";

type StoryCardProps = {
  story: Story;
  /** 列表索引，用於進場依序彈入 */
  index?: number;
  /** list：橫式列表（預設）；grid：直式卡片 */
  variant?: "list" | "grid";
  /** 隱藏日期 / 時長 / 年齡（僅保留 EP）；首頁列表用 */
  hideMeta?: boolean;
  /** D4 fallback：列表封面 DOM 標記；同頁可能重複 slug 時關閉 */
  sharedCoverMorph?: boolean;
  /**
   * `/stories` 找故事目錄。桌機大圖／列表只靠 `<html>` 旗標切 CSS，
   * 不走 variant，避免切換 remount。
   */
  catalog?: boolean;
  /** 覆寫封面 sizes；目錄卡預設用 `STORIES_CATALOG_COVER_SIZES` */
  coverSizes?: string;
  /** 目錄父層集中提供已完成集合，避免每張卡重複訂閱 progress store。 */
  completedStories?: ReadonlySet<string>;
  /**
   * 捲動進場。單集頁「接著聽」關掉：進場前卡片是透明的，
   * 在頁尾前面會看起來像一大塊空白。
   */
  scrollEnter?: boolean;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function StoryCard({
  story,
  index = 0,
  variant = "list",
  hideMeta = false,
  sharedCoverMorph = true,
  catalog = false,
  coverSizes,
  completedStories,
  scrollEnter = true,
  i18n = zhI18n,
}: StoryCardProps) {
  const isGrid = variant === "grid";
  // 列表縮圖 96×96（≤480px 為 120×120，美術審 M5）；grid 約 220px。避免預設 640px sizes。
  const thumbSizes =
    coverSizes ??
    (catalog
      ? STORIES_CATALOG_COVER_SIZES
      : isGrid
        ? "(max-width: 640px) 46vw, 220px"
        : "(max-width: 480px) 120px, 96px");
  const staggerClass = `scrollEnterStagger${(index % 3) + 1}`;
  const enterClass = scrollEnter ? `scrollEnter ${staggerClass}` : "";

  return (
    <Link
      href={localePath(i18n.locale, `/story/${story.slug}`)}
      className={`${styles.card} ${isGrid ? styles.cardGrid : ""} ${catalog ? styles.catalogCard : ""} ${enterClass} press-squash`}
    >
      <div
        data-protected="image"
        className={`${styles.thumbWrap} ${isGrid ? styles.thumbWrapGrid : ""}`}
        style={{ backgroundColor: `${story.color}22` }}
      >
        {sharedCoverMorph ? (
          <StoryCoverMorph slug={story.slug}>
            <StoryImage
              src={storyCoverPath(story.slug)}
              alt=""
              fill
              sizes={thumbSizes}
              className={styles.thumb}
            />
          </StoryCoverMorph>
        ) : (
          <StoryImage
            src={storyCoverPath(story.slug)}
            alt=""
            fill
            sizes={thumbSizes}
            className={styles.thumb}
          />
        )}
        {/* 星章不受 hideMeta 控制：它是圖形獎勵而非 meta 文字，且首頁精簡列表
            正是最需要「哪些聽過」的地方。 */}
        <StoryProgressBadge slug={story.slug} completedStories={completedStories} />
      </div>

      <span className={`${styles.body} ${isGrid ? styles.bodyGrid : ""}`}>
        <span className={styles.meta}>
          {/* EP chip 固定淡紫。story.color 是六色粉彩之一，只做縮圖與標籤的淡底，
              不當「開始看故事」的按鈕底。 */}
          <span className={`${styles.ep} marker marker-lilac`}>EP {story.ep}</span>
          {/* 不受 hideMeta 控制：家長點進去前就要知道這集沒有翻頁插圖。 */}
          {isCoverOnlyStory(story) && <CoverOnlyTag i18n={i18n} />}
          {catalog && story.duration ? (
            <span>{i18n.dict.story.duration} {story.duration}</span>
          ) : null}
          {!hideMeta && (
            <>
              <span>{formatDate(story.date)}</span>
              {!catalog && story.duration ? <span>{story.duration}</span> : null}
              <StoryAge ageRange={story.ageRange} i18n={i18n} />
            </>
          )}
        </span>

        <span className={styles.title} role="heading" aria-level={3}>
          <StoryTitleText text={storyDisplayTitle(story)} />
        </span>

        {story.summary && <span data-protected="text" className={styles.summary}>{story.summary}</span>}

        <span className={`${styles.footer} ${isGrid ? styles.footerGrid : ""}`}>
          {story.tags && story.tags.length > 0 && (
            <span className={styles.tags}>
              {story.tags.map((t) => (
                <TagChip key={t} color={story.color}>
                  {t}
                </TagChip>
              ))}
            </span>
          )}
          {/* 底色用 story.color 淡染，字色不覆寫（沿用 --ink）：story.color 為自由
              指定 hex，直接當前景色時對比僅 2.1–3.2:1，不過 WCAG AA。 */}
          <span
            className={styles.arrow}
            style={{ backgroundColor: `${story.color}1f` }}
            aria-hidden
          >
            <Icon name="play" size={12} />
          </span>
        </span>
      </span>
    </Link>
  );
}
