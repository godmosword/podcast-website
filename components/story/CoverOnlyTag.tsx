import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import styles from "./CoverOnlyTag.module.css";

type CoverOnlyTagProps = {
  /** 版位用（例如最新集緞帶旁要多留距離）；外觀一律由本元件決定。 */
  className?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 單圖集標籤「封面＋字幕」：故事卡、/stories 最新集、單集頁共用同一個長相。 */
export default function CoverOnlyTag({ className, i18n = zhI18n }: CoverOnlyTagProps) {
  return (
    <span className={className ? `${styles.tag} ${className}` : styles.tag}>
      {i18n.dict.story.coverOnly}
    </span>
  );
}
