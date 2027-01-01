import { counterpartPath, type Locale } from "@/lib/i18n/locale";
import styles from "./LanguageSwitch.module.css";

/**
 * 中英切換膠囊（2026-12-29 的抽屜小字連結改成這顆）：目前語言是白色那格、不能點，另一格是連結。
 * ≥768 放頂欄（選單鈕左邊），手機放抽屜最上面；兩處都在 DOM，由 CSS 只顯示一處。
 * 用一般 `<a>` 整頁載入：`<html lang>` 與字典要跟著換，理由見 SiteNavBar 的 EnglishNavLinks。
 */
export default function LanguageSwitch({
  pathname,
  locale,
  label,
  place,
  englishSlugs = [],
  onNavigate,
}: {
  pathname: string;
  locale: Locale;
  label: string;
  place: "bar" | "drawer";
  englishSlugs?: readonly string[];
  onNavigate: () => void;
}) {
  const options = [
    { id: "zh", lang: "zh-Hant", text: "中文" },
    { id: "en", lang: "en", text: place === "bar" ? "EN" : "English" },
  ] as const;
  return (
    <div
      className={`${styles.root} ${place === "bar" ? styles.bar : styles.drawer}`}
      role="group"
      data-language-switch={place}
      aria-label={label}
    >
      {options.map((option) =>
        option.id === locale ? (
          <span key={option.id} className={styles.option} lang={option.lang} aria-current="true">
            <span className={styles.text}>{option.text}</span>
          </span>
        ) : (
          <a
            key={option.id}
            href={counterpartPath(pathname, englishSlugs)}
            className={styles.option}
            hrefLang={option.lang}
            lang={option.lang}
            aria-label={option.id === "en" ? "English" : undefined}
            onClick={onNavigate}
          >
            <span className={styles.text}>{option.text}</span>
          </a>
        ),
      )}
    </div>
  );
}
