/**
 * 官網 build 產物裡的英文版檢查，純函式。實際 build 由 scripts/verify-official-build.ts 執行。
 */

import { CANONICAL_SITE_URL } from "../../lib/site-url";

const SITE_ORIGIN = CANONICAL_SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 指向 `/en` 的連結、canonical、hreflang 或 sitemap 網址。導覽列判斷語系用的程式碼不算。 */
const ENGLISH_URL_PATTERNS: readonly RegExp[] = [
  // HTML 的 href="/en…"，以及 RSC 資料裡的 "href":"/en…"（可能多一層跳脫）。
  /href\\?["']?\s*[=:]\s*\\?["']\/en(?=[/?#"'\\])/i,
  // 本站的絕對網址：canonical、og:url、JSON-LD、sitemap、RSS。別人網站的 /en/ 不算，文章與景點頁會引用。
  new RegExp(`${SITE_ORIGIN}/en(?=[/?#"'<\\\\\\s]|$)`, "i"),
  /hreflang\\?["']?\s*[=:]\s*\\?["']en\\?["']/i,
];

export function englishUrlLeak(text: string): string | undefined {
  for (const pattern of ENGLISH_URL_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return text.slice(Math.max(0, match.index - 40), match.index + 80);
  }
  return undefined;
}

type Redirect = { source: string; destination: string; statusCode?: number };

export type OfficialBuildOutput = {
  /** app-path-routes-manifest.json 的公開路由。 */
  routes: readonly string[];
  /** routes-manifest.json 的 redirects。 */
  redirects: readonly Redirect[];
  /** 預先產生的頁面：檔名 → 內容。 */
  pages: Iterable<readonly [file: string, content: string]>;
};

const isEnglishPath = (path: string) => /^\/en(?:\/|$)/.test(path);

/**
 * 依發行開關檢查產物，回傳問題清單。
 * 關閉時英文版不能留下任何痕跡，`/en/*` 要用 307 轉走；打開時不能還留著轉址把英文頁蓋掉。
 */
export function officialEnglishProblems(
  { routes, redirects, pages }: OfficialBuildOutput,
  englishEnabled: boolean,
): string[] {
  const englishRedirects = redirects.filter(({ source }) => isEnglishPath(source));
  if (englishEnabled) {
    return [
      ...(routes.includes("/en") ? [] : ["開關已打開，但沒有 /en 首頁"]),
      ...englishRedirects.map(({ source }) => `開關已打開，但 ${source} 還會被轉走`),
    ];
  }

  const problems = routes
    .filter(isEnglishPath)
    .map((route) => `開關關閉，但仍有路由 ${route}`);
  if (!englishRedirects.some(({ destination }) => destination === "/")) {
    problems.push("開關關閉，但沒有把 /en/* 轉回中文站的規則");
  }
  for (const { source, statusCode } of englishRedirects) {
    if (statusCode !== 307) problems.push(`${source} 應為 307，實際 ${statusCode ?? "沒有狀態碼"}`);
  }
  let sawHome = false;
  for (const [file, content] of pages) {
    if (file === "index.html") sawHome = true;
    const leak = englishUrlLeak(content);
    if (leak) problems.push(`${file} 有英文版連結：${leak}`);
  }
  // Next 換了產物的位置或副檔名時，上面會一頁都沒掃到卻全部通過。
  if (!sawHome) problems.push("沒有掃到首頁 index.html，產物的位置可能變了");
  return problems;
}
