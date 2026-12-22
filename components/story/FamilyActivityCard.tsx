import type { FamilyActivity } from "@/data/family-activities";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import Icon from "@/components/ui/Icon";
import styles from "./FamilyActivityCard.module.css";

type Props = {
  slug: string;
  familyActivity: FamilyActivity;
  accent?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 「聽完聊一聊」親子延伸卡片；無資料時由父層不渲染。 */
export default function FamilyActivityCard({ slug, familyActivity, accent, i18n = zhI18n }: Props) {
  const headingId = `family-activity-${slug}`;

  return (
    <section
      className={styles.wrap}
      style={accent ? { ["--accent" as string]: accent } : undefined}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className={styles.heading}>
        <Icon name="chat" size={22} className={styles.headingIcon} />
        {i18n.dict.story.afterStory}
      </h2>
      <p className={styles.question}>{familyActivity.question}</p>
      {familyActivity.activity ? (
        <p className={styles.activity}>
          <span className={styles.activityLabel}>{i18n.dict.story.tryThis}</span>
          {familyActivity.activity}
        </p>
      ) : null}
    </section>
  );
}
