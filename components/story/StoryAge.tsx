import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import styles from "./StoryAge.module.css";

type StoryAgeProps = {
  ageRange?: string;
  className?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 年齡建議標示；未填 ageRange 時不渲染。 */
export default function StoryAge({ ageRange, className = "", i18n = zhI18n }: StoryAgeProps) {
  if (!ageRange?.trim()) return null;

  return (
    <span className={`${styles.age} ${className}`.trim()} title={i18n.dict.story.ageHint}>
      {ageRange}
    </span>
  );
}
