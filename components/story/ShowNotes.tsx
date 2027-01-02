import type { ParentGuide } from "@/lib/geo/geo-content-contract";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import Icon from "@/components/ui/Icon";
import styles from "./ShowNotes.module.css";

type Props = {
  slug: string;
  parentGuide: ParentGuide;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 家長共讀指引（較完整）；預設收合，不與 FamilyActivityCard 重複維護。 */
export default function ShowNotes({ slug, parentGuide, i18n = zhI18n }: Props) {
  const summaryId = `parent-guide-summary-${slug}`;
  const promptsId = `parent-guide-prompts-${slug}`;

  return (
    <details className={styles.wrap}>
      <summary className={styles.summary}>
        <Icon name="chevron-right" size={16} className="icon-lead icon-disclosure" />
        {i18n.dict.story.parentGuide}
      </summary>
      <div className={styles.body}>
        <p id={summaryId} className={styles.lede}>
          {parentGuide.summary}
        </p>
        <h3 className={styles.heading}>{i18n.dict.story.parentGuidePrompts}</h3>
        <ul id={promptsId} className={styles.promptList}>
          {parentGuide.prompts.map((prompt, index) => (
            <li key={`${slug}-parent-guide-${index}`}>{prompt}</li>
          ))}
        </ul>
      </div>
    </details>
  );
}
