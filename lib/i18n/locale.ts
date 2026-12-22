/** 站內兩種語系。中文網址沒有前綴，英文一律在 `/en` 底下。 */
export type Locale = "zh" | "en";

const EN_PREFIX = "/en";

/** 由網址判斷語系。`/en` 與 `/en/...` 才是英文；`/english` 之類不算。 */
export function localeFromPath(pathname: string | null | undefined): Locale {
  if (!pathname) return "zh";
  return /^\/en(?:[/?#]|$)/.test(pathname) ? "en" : "zh";
}

/** `<html lang>` 與容器 `lang` 的值。 */
export function htmlLang(locale: Locale): "zh-Hant" | "en" {
  return locale === "en" ? "en" : "zh-Hant";
}

/**
 * 中文站內路徑 → 該語系的路徑。傳入值一律是中文路徑（可帶 query 與 hash）。
 * `localePath("en", "/")` 是 `/en`，不是 `/en/`。
 */
export function localePath(locale: Locale, path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error(`localePath 只收站內根相對路徑，收到「${path}」。`);
  }
  if (localeFromPath(path) === "en") {
    throw new Error(`localePath 要傳中文路徑，收到「${path}」。`);
  }
  if (locale === "zh") return path;
  // 首頁的 "/" 只留下後面的 query／hash，避免組出 "/en/"。
  return EN_PREFIX + path.replace(/^\/(?=[?#]|$)/, "");
}

/** 去掉語系前綴，回到中文路徑的寫法，供路由判斷共用。 */
export function stripLocalePrefix(pathname: string): string {
  if (localeFromPath(pathname) === "zh") return pathname;
  const rest = pathname.slice(EN_PREFIX.length);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

const STORY_DETAIL = /^\/story\/([^/]+)$/;
const PAIRED_PAGES = new Set(["/", "/stories", "/characters", "/about"]);

/**
 * 語言切換的目的地。只對應路徑，不帶篩選參數。
 * `englishSlugs` 是有英文版的集數，只有從中文切到英文時用得到。
 */
export function counterpartPath(
  pathname: string | null | undefined,
  englishSlugs: readonly string[] = [],
): string {
  const path = pathname || "/";
  // 去掉結尾斜線，但首頁要留著。不用 lookbehind：Safari 16.4 之前不支援，每一頁的導覽列都會載入這支。
  const base = stripLocalePrefix(path).replace(/(.)\/$/, "$1");
  const storySlug = STORY_DETAIL.exec(base)?.[1];

  if (localeFromPath(path) === "en") {
    return PAIRED_PAGES.has(base) || storySlug ? base : "/";
  }
  if (PAIRED_PAGES.has(base)) return localePath("en", base);
  if (storySlug) {
    return englishSlugs.includes(storySlug) ? localePath("en", base) : localePath("en", "/stories");
  }
  return localePath("en", "/");
}

/** 字典樣板代入：`{n}` 換成 `vars.n`。字典要能從 Server 傳給 Client，所以不放函式。 */
export function fill(template: string, vars: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = vars[key];
    if (value === undefined) throw new Error(`字典樣板「${template}」缺少 ${key}。`);
    return String(value);
  });
}

/**
 * 首次繪製前就把 `/en` 的 `<html lang>` 設成 `en`。根 layout 是中英共用的靜態版面，
 * 沒辦法在伺服器端分開輸出。站內換頁由 `HtmlLangSync` 接手。
 */
export const LOCALE_INIT_SCRIPT =
  'if(/^\\/en(?:\\/|$)/.test(location.pathname))document.documentElement.lang="en"';
