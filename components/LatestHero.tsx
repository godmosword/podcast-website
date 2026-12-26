import Link from "next/link";
import type { Story } from "@/data/content";
import { storyCoverPath } from "@/lib/story-utils";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill, localePath } from "@/lib/i18n/locale";
import StoryImage from "./StoryImage";
import Ribbon from "./decor/Ribbon";
import Sparkle from "./decor/Sparkle";
import decor from "./decor/decor.module.css";
import { storyDisplayTitle } from "@/lib/story-title";
import { isCoverOnlyStory } from "@/lib/story-format";
import CoverOnlyTag from "@/components/story/CoverOnlyTag";
import Icon from "@/components/ui/Icon";
import styles from "./LatestHero.module.css";

/**
 * 封面實際寬度：手機（<768）並置時 `clamp(104px, calc(58% - 44px), 200px)`，320／390／430px 約
 * 104／145／168px，都不超過 40vw；768–979 對半、≥980 約 600px。預設的 100vw 會讓 390px 手機抓 1200 寬的圖。
 */
export const LATEST_HERO_COVER_SIZES = "(max-width: 767px) 40vw, (max-width: 979px) 50vw, 640px";

type LatestHeroProps = {
  story: Story;
  /** 這張封面是頁面第一屏最大的圖（/stories）時設 true，讓它優先下載。 */
  priority?: boolean;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function LatestHero({ story, priority = false, i18n = zhI18n }: LatestHeroProps) {
  const { locale, dict } = i18n;
  return (
    <Link
      href={localePath(locale, `/story/${story.slug}`)}
      className={styles.hero}
    >
      <div className={styles.topRow}>
        <Ribbon color={story.color}>{fill(dict.stories.latestRibbon, { ep: story.ep })}</Ribbon>
        {isCoverOnlyStory(story) && <CoverOnlyTag className={styles.coverOnly} i18n={i18n} />}
      </div>

      <div className={styles.coverWrap}>
        {/* 同一頁只能有一張優先下載的大圖：由頁面決定是這張還是 SiteHeader 的品牌大圖。 */}
        <StoryImage
          large
          priority={priority}
          sizes={LATEST_HERO_COVER_SIZES}
          src={storyCoverPath(story.slug)}
          alt={fill(dict.story.coverAlt, { title: storyDisplayTitle(story) })}
          fill
          className={styles.cover}
        />
        <Sparkle
          className={`${styles.sparkle} ${decor.sparkleAnim}`}
          size={22}
        />
      </div>

      <div className={styles.info}>
        <span className={styles.title} role="heading" aria-level={2}>
          {storyDisplayTitle(story)}
        </span>
        {story.summary && (
          <span data-protected="text" className={styles.summary}>{story.summary}</span>
        )}
        {/* 美術審 H1 收尾：/stories 的唯一主行動，改吃 --cta-solid-*（暖深墨＋白字）；
            story.color 淡底留給列表 StoryCard 的 chip，主鈕不再是最弱的一顆。 */}
        <span className={styles.cta}>{dict.stories.latestCta}<Icon name="arrow-right" size={16} className="icon-trail" /></span>
      </div>
    </Link>
  );
}
