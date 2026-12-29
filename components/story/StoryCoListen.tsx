import type { Story } from "@/data/content";
import FamilyActivityCard from "@/components/story/FamilyActivityCard";
import ShowNotes from "@/components/story/ShowNotes";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import Icon from "@/components/ui/Icon";
import styles from "./StoryCoListen.module.css";

export const STORY_CO_LISTEN_ID = "co-listen";

type CoListenFields = Pick<Story, "familyActivity" | "parentGuide" | "reflectionPrompt">;

export function hasStoryCoListen(story: CoListenFields): boolean {
  return (
    Boolean(story.familyActivity) ||
    Boolean(story.parentGuide) ||
    Boolean(story.reflectionPrompt)
  );
}

type StoryCoListenProps = {
  story: Story;
  /** 給孩子的提問。不傳就只有 `reflectionPrompt` 那一題；英文版每集有兩題。 */
  questions?: readonly string[];
  /** 外框沿用故事頁「故事大綱」的卡片與摘要樣式，兩個收合區長得一樣。 */
  className?: string;
  summaryClassName?: string;
  iconClassName?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/**
 * 本集的「給爸媽：一起聊聊」：親子小活動、家長指引、聽完提問。
 * 預設展開，且這一頁只出現這一次。原本集中在 /for-parents#co-listen 的總表，
 * 2026-10-18 搬回各集頁。
 */
export default function StoryCoListen({
  story,
  questions = story.reflectionPrompt ? [story.reflectionPrompt.child] : [],
  className,
  summaryClassName,
  iconClassName,
  i18n = zhI18n,
}: StoryCoListenProps) {
  if (!hasStoryCoListen(story)) return null;

  return (
    <details id={STORY_CO_LISTEN_ID} className={className} open>
      <summary className={summaryClassName}>
        <Icon name="chevron-right" size={18} className={`icon-lead icon-disclosure ${iconClassName ?? ""}`} />
        {i18n.dict.story.talk}
      </summary>
      <div className={styles.body}>
        {story.familyActivity ? (
          <FamilyActivityCard
            slug={story.slug}
            familyActivity={story.familyActivity}
            i18n={i18n}
          />
        ) : null}
        {story.parentGuide ? (
          <ShowNotes slug={story.slug} parentGuide={story.parentGuide} i18n={i18n} />
        ) : null}
        {story.reflectionPrompt ? (
          <div className={styles.reflection}>
            {questions.map((question) => (
              <p key={question} className={styles.reflectionChild}>
                {question}
              </p>
            ))}
            <p className={styles.reflectionParent}>
              {i18n.dict.story.forParents}{story.reflectionPrompt.parentFollowUp}
            </p>
          </div>
        ) : null}
      </div>
    </details>
  );
}
