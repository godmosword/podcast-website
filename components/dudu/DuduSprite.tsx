import type { DuduEmotion } from "@/data/dudu-emotions";
import { emotionSrc } from "@/data/dudu-emotions";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill } from "@/lib/i18n/locale";
import styles from "./DuduSprite.module.css";

type DuduSpriteProps = {
  emotion: DuduEmotion;
  className?: string;
  /** 裝飾用時 alt 留空。 */
  decorative?: boolean;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 嘟嘟表情 primitive（單張 sprite + 換圖 pop）。 */
export default function DuduSprite({
  emotion,
  className,
  decorative = true,
  i18n = zhI18n,
}: DuduSpriteProps) {
  const t = i18n.dict.dudu;
  const classes = [styles.sprite, className].filter(Boolean).join(" ");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={emotion}
      src={emotionSrc(emotion)}
      alt={decorative ? "" : fill(t.label, { label: t.name, emotion: t[emotion] })}
      decoding="async"
      className={classes}
      aria-hidden={decorative || undefined}
    />
  );
}
