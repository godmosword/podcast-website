import type { CaptionSize } from "@/lib/progress-store";
import type { CaptionWindow } from "@/lib/story/subtitle-cue";
import styles from "./StoryPlayer.module.css";

type StoryCaptionStackProps = {
  window: CaptionWindow;
  size: CaptionSize;
  /** 句切換動畫 key（mode-index） */
  cueKey: string;
  /** 字幕的語言；和頁面語言相同時不必填。 */
  lang?: string;
};

/** 只顯示當前一句，維持畫面聚焦的 liquid glass 字幕。 */
export default function StoryCaptionStack({
  window,
  size,
  cueKey,
  lang,
}: StoryCaptionStackProps) {
  const { current } = window;
  if (!current) return null;

  return (
    <div data-protected="text" className={styles.captionWrap} data-size={size} lang={lang}>
      <div className={styles.captionStack} aria-live="polite">
        <p
          key={cueKey}
          className={styles.captionCurrent}
          data-role="current"
        >
          {current}
        </p>
      </div>
    </div>
  );
}
