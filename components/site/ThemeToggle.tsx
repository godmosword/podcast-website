"use client";

import { useTheme } from "@/components/site/ThemeProvider";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import {
  LIGHT_THEME,
  NIGHT_THEME,
  SYSTEM_THEME_MODE,
  type ThemeMode,
} from "@/lib/theme";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/data/icons";
import styles from "./ThemeToggle.module.css";

type ThemeToggleProps = {
  compact?: boolean;
  /** 僅顯示圖示，用於首頁標語旁（循環：系統 → 日間 → 夜晚） */
  iconOnly?: boolean;
  /** 純文字短標籤段控（日／夜／系統），不顯示圖示 */
  textOnly?: boolean;
};

/** 全站線條圖示（不用 emoji：各裝置長相不同、夜間只能降飽和）。 */
const MODE_ICONS: Record<ThemeMode, IconName> = {
  system: "theme-system",
  light: "sun",
  night: "moon",
};

export default function ThemeToggle({
  compact = false,
  iconOnly = false,
  textOnly = false,
}: ThemeToggleProps) {
  const t = useI18n().dict.theme;
  const modeLabels: Record<ThemeMode, string> = {
    system: t.system,
    light: t.light,
    night: t.night,
  };
  const modeShortLabels: Record<ThemeMode, string> = {
    system: t.systemShort,
    light: t.lightShort,
    night: t.nightShort,
  };
  const { mode, theme, setMode, cycleMode } = useTheme();

  if (iconOnly) {
    return (
      <button
        type="button"
        className={`${styles.toggle} ${styles.iconOnly}`}
        onClick={cycleMode}
        aria-label={fill(t.current, { mode: modeLabels[mode] })}
        aria-pressed={theme === NIGHT_THEME}
      >
        <Icon name={MODE_ICONS[mode]} size={24} className={styles.glyph} />
      </button>
    );
  }

  return (
    <div
      className={`${styles.group} ${compact ? styles.compact : ""} ${textOnly ? styles.groupText : ""}`}
      role="group"
      aria-label={t.label}
    >
      {([LIGHT_THEME, NIGHT_THEME, SYSTEM_THEME_MODE] as const).map((option) => {
        const active = mode === option;
        return (
          <button
            key={option}
            type="button"
            className={`${styles.segment} ${active ? styles.segmentActive : ""} ${textOnly ? styles.segmentText : ""}`}
            onClick={() => setMode(option)}
            aria-pressed={active}
            aria-label={modeLabels[option]}
          >
            {!textOnly && <Icon name={MODE_ICONS[option]} size={20} className={styles.glyph} />}
            {textOnly ? (
              <span className={styles.label}>{modeShortLabels[option]}</span>
            ) : (
              !compact && (
                <span className={styles.label}>{modeLabels[option]}</span>
              )
            )}
          </button>
        );
      })}
    </div>
  );
}
