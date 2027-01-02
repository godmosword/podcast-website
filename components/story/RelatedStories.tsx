import type { ReactNode } from "react";
import type { Story } from "@/data/content";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import StoryCard from "./StoryCard";
import styles from "./RelatedStories.module.css";

type RelatedStoriesProps = {
  stories: Story[];
  /** 接著聽的那一集（由新到舊的下一筆，也就是較舊的一集），顯示為可點的封面卡 */
  nextStory?: Story | null;
  /** 頁尾與「接著聽」同一列的島嶼連結 */
  zone?: ReactNode;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

const NEXT_HEADING_ID = "story-next-heading";
const RELATED_HEADING_ID = "story-related-heading";

export default function RelatedStories({
  stories,
  nextStory = null,
  zone = null,
  i18n = zhI18n,
}: RelatedStoriesProps) {
  const t = i18n.dict.story;
  if (stories.length === 0 && !nextStory && !zone) return null;

  // 英文最早一集沒有「接著聽」，下面的卡片會直接接在上一區後面，要補看得到的標題。中文版面不動。
  const relatedAsHeading = i18n.locale === "en" && !nextStory && stories.length > 0;

  return (
    <section
      className={styles.section}
      // 有「接著聽」標題時用它命名這一區，讀屏不會先後念出兩個不同的名字。
      {...(nextStory
        ? { "aria-labelledby": NEXT_HEADING_ID }
        : relatedAsHeading
          ? { "aria-labelledby": RELATED_HEADING_ID }
          : { "aria-label": t.related })}
    >
      {relatedAsHeading ? (
        <div className={styles.nextHead}>
          <h2 id={RELATED_HEADING_ID} className={styles.nextLabel}>
            {t.related}
          </h2>
        </div>
      ) : null}

      {nextStory || zone ? (
        <div className={styles.nextHead}>
          {nextStory ? (
            <h2 id={NEXT_HEADING_ID} className={styles.nextLabel}>
              {t.next}
            </h2>
          ) : null}
          {zone}
        </div>
      ) : null}

      {nextStory ? (
        <div className={styles.nextCard}>
          {/* 整張封面卡可點；accent 只留給卡上既有的 EP／箭頭淡底，不拿來當文字色。 */}
          <StoryCard story={nextStory} hideMeta sharedCoverMorph={false} scrollEnter={false} i18n={i18n} />
        </div>
      ) : null}

      {stories.length > 0 && nextStory ? (
        // 有「接著聽」那張卡時才需要：沒有這行，下面三張看起來像同一串播放清單。
        <h3 id={RELATED_HEADING_ID} className={styles.relatedLabel}>
          {t.related}
        </h3>
      ) : null}

      {stories.length > 0 ? (
        <ul
          className={styles.list}
          // 有可見小標就用它命名，讀屏不會把「相關故事」念兩次。
          {...(nextStory || relatedAsHeading
            ? { "aria-labelledby": RELATED_HEADING_ID }
            : { "aria-label": t.related })}
        >
          {stories.map((story, i) => (
            <li key={story.slug}>
              <StoryCard story={story} index={i} hideMeta scrollEnter={false} i18n={i18n} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
