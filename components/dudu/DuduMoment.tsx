"use client";

import type { ReactNode } from "react";
import type { DuduEmotion } from "@/data/dudu-emotions";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import DuduSprite from "./DuduSprite";
import styles from "./DuduMoment.module.css";

type DuduMomentVariant = "inline" | "badge" | "companion";

type DuduMomentProps = {
  emotion: DuduEmotion;
  /** 無障礙標籤（互動或裝飾說明）。 */
  label: string;
  variant?: DuduMomentVariant;
  /** 可點擊時提供；預設裝飾。 */
  interactive?: boolean;
  onInteract?: () => void;
  children?: ReactNode;
  className?: string;
  hidden?: boolean;
};

/**
 * 嘟嘟情境 wrapper：404／載入／完播／角落夥伴等共用。
 * 互動時 tabIndex=0（UX-P2-4）。
 */
export default function DuduMoment({
  emotion,
  label,
  variant = "inline",
  interactive = false,
  onInteract,
  children,
  className,
  hidden = false,
}: DuduMomentProps) {
  const i18n = useI18n();
  const t = i18n.dict.dudu;
  const fullLabel = fill(t.label, { label, emotion: t[emotion] });
  const rootClass = [
    styles.root,
    styles[variant],
    hidden ? styles.hidden : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const sprite = <DuduSprite emotion={emotion} decorative={!interactive} i18n={i18n} />;

  if (interactive) {
    return (
      <div className={rootClass}>
        <button
          type="button"
          className={styles.interactive}
          onClick={onInteract}
          aria-label={fullLabel}
        >
          <span className={styles.frame}>{sprite}</span>
        </button>
        {children ? <p className={styles.caption}>{children}</p> : null}
      </div>
    );
  }

  return (
    <div className={rootClass} role="img" aria-label={fullLabel}>
      <span className={styles.frame}>{sprite}</span>
      {children ? <p className={styles.caption}>{children}</p> : null}
    </div>
  );
}
