import { COVER_ONLY_LABEL } from "@/lib/story-format";
import styles from "./CoverOnlyTag.module.css";

type CoverOnlyTagProps = {
  /** 版位用（例如最新集緞帶旁要多留距離）；外觀一律由本元件決定。 */
  className?: string;
};

/** 單圖集標籤「封面＋字幕」：故事卡、/stories 最新集、單集頁共用同一個長相。 */
export default function CoverOnlyTag({ className }: CoverOnlyTagProps) {
  return (
    <span className={className ? `${styles.tag} ${className}` : styles.tag}>
      {COVER_ONLY_LABEL}
    </span>
  );
}
