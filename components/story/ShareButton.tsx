"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { trackShareClick } from "@/lib/analytics";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import Icon from "@/components/ui/Icon";
import styles from "./ShareButton.module.css";

type ShareButtonProps = {
  shareUrl: string;
  lineUrl: string;
  /** 供分享點擊事件（D12）；無 slug 則不送 analytics。 */
  storySlug?: string;
  leading?: ReactNode;
  className?: string;
  /** 單集頁：底線文字，保留可見字與複製狀態。 */
  appearance?: "solid" | "quiet";
};

function LineIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden focusable="false">
      <path
        fill="#06C755"
        d="M19.5 4.5C17.2 2.8 14.2 2 11 2 5.5 2 1 5.6 1 10.5c0 2.8 1.5 5.3 3.9 6.9-.2.7-.7 2.5-.8 2.9-.1.4.1.8.5.9.3.1.6 0 .8-.2.3-.2 2.8-1.9 3.9-2.7.7.1 1.4.2 2.1.2 5.5 0 10-3.6 10-8.5S24.8 6.2 19.5 4.5z"
      />
    </svg>
  );
}

export default function ShareButton({
  shareUrl,
  lineUrl,
  storySlug,
  leading,
  className,
  appearance = "solid",
}: ShareButtonProps) {
  const t = useI18n().dict.story;
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyState("copied");
      if (storySlug) trackShareClick(storySlug, "copy_link");
      window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("failed");
      window.setTimeout(() => setCopyState("idle"), 2500);
    }
  }

  return (
    <div
      className={[styles.row, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={leading ? t.actions : t.share}
    >
      {leading}
      <button
        type="button"
        className={[styles.btn, appearance === "quiet" ? styles.quiet : ""]
          .filter(Boolean)
          .join(" ")}
        onClick={copyLink}
        aria-live="polite"
      >
        <span className={styles.icon}>
          <Icon name="link" size={18} />
        </span>
        <span>
          {copyState === "copied"
            ? t.copied
            : copyState === "failed"
              ? t.copyFailed
              : t.copyLink}
        </span>
      </button>
      <a
        href={lineUrl}
        className={[
          styles.btn,
          styles.line,
          appearance === "quiet" ? styles.quiet : "",
        ]
          .filter(Boolean)
          .join(" ")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.lineLabel}
        title={t.lineLabel}
        onClick={() => {
          if (storySlug) trackShareClick(storySlug, "line");
        }}
      >
        <span className={styles.icon}>
          <LineIcon />
        </span>
        <span>{t.line}</span>
      </a>
    </div>
  );
}
