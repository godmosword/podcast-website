/**
 * IndexNow 送出清單的純函式：解析 sitemap、比對 push 前後差異、過濾網址、解析命令列參數。
 * 網路、git、檔案讀寫留在 scripts/submit-indexnow.ts。
 */
import { OFFICIAL_SITE_ORIGIN } from "../../lib/site-edition";
export type SitemapEntry = {
  readonly loc: string;
  readonly lastmod: string | null;
};
export type SubmitMode = "auto" | "urls" | "since" | "all";
export type CliOptions = {
  readonly dryRun: boolean;
  readonly mode: SubmitMode;
  readonly urls: readonly string[];
  readonly sinceDays: number | null;
};
const XML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};
function decodeXml(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|apos);/g, (m) => XML_ENTITIES[m] ?? m);
}
/** 解析 sitemap.xml；沒有 <loc> 的 <url> 直接略過。 */
export function parseSitemap(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const loc = /<loc>\s*([\s\S]*?)\s*<\/loc>/.exec(block)?.[1];
    if (!loc) continue;
    const lastmod = /<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/.exec(block)?.[1] ?? null;
    entries.push({ loc: decodeXml(loc.trim()), lastmod: lastmod ? lastmod.trim() : null });
  }
  return entries;
}
/** 後台 /studio 與其子路徑、所有 /api 與 /api/ 子路徑都不送。 */
function isPrivatePath(path: string): boolean {
  return (
    path === "/studio" ||
    path.startsWith("/studio/") ||
    path === "/api" ||
    path.startsWith("/api/")
  );
}
/**
 * 只保留正式網域（https）、排除後台與 API、去掉 #fragment、去重。
 * 首頁統一寫成 https://carcarplayground.com（與 sitemap 一致）。
 */
export function filterOfficialUrls(urls: readonly string[]): {
  accepted: string[];
  rejected: { url: string; reason: string }[];
} {
  const accepted: string[] = [];
  const rejected: { url: string; reason: string }[] = [];
  const seen = new Set<string>();
  for (const raw of urls) {
    const value = raw.trim();
    if (!value) continue;
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      rejected.push({ url: value, reason: "不是合法網址" });
      continue;
    }
    if (parsed.protocol !== "https:" || parsed.origin !== OFFICIAL_SITE_ORIGIN || parsed.username || parsed.password) {
      rejected.push({ url: value, reason: "不是正式網域" });
      continue;
    }
    let path: string;
    try {
      path = decodeURIComponent(parsed.pathname).replace(/^\/+/, "/");
    } catch {
      rejected.push({ url: value, reason: "路徑編碼錯誤" });
      continue;
    }
    if (isPrivatePath(path)) {
      rejected.push({ url: value, reason: "後台或 API 路徑" });
      continue;
    }
    parsed.hash = "";
    const isHome = parsed.pathname === "/" && !parsed.search;
    const normalized = isHome ? OFFICIAL_SITE_ORIGIN : parsed.toString();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    accepted.push(normalized);
  }
  return { accepted, rejected };
}
/**
 * push 前後 sitemap 差異：
 * - 新增的網址
 * - lastmod 改變的網址（含從無到有、從有到無）
 * - 從 sitemap 移除的網址（IndexNow 允許通知已刪除或下架的頁面）
 */
export function diffSitemaps(
  before: readonly SitemapEntry[],
  after: readonly SitemapEntry[],
): string[] {
  const prev = new Map(before.map((e) => [e.loc, e.lastmod]));
  const next = new Map(after.map((e) => [e.loc, e.lastmod]));
  const changed: string[] = [];
  for (const [loc, lastmod] of next) {
    if (!prev.has(loc) || prev.get(loc) !== lastmod) changed.push(loc);
  }
  for (const loc of prev.keys()) {
    if (!next.has(loc)) changed.push(loc);
  }
  return changed;
}
/** lastmod 可能是完整時間或只有日期；只有日期時視為台北時間當天 00:00。解析失敗回 null。 */
export function parseLastmod(value: string | null): number | null {
  if (!value) return null;
  const t = Date.parse(value.length === 10 ? value + "T00:00:00+08:00" : value);
  return Number.isNaN(t) ? null : t;
}
/** 最近 N 天內 lastmod 有更新的網址；沒有 lastmod 的不列入。 */
export function recentByLastmod(
  entries: readonly SitemapEntry[],
  days: number,
  now: number = Date.now(),
): string[] {
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  return entries
    .filter((e) => {
      const t = parseLastmod(e.lastmod);
      return t !== null && t >= cutoff && t <= now;
    })
    .map((e) => e.loc);
}
function readOption(argv: readonly string[], name: string): string | undefined {
  const prefix = "--" + name + "=";
  const inline = argv.find((a) => a.startsWith(prefix));
  if (inline !== undefined) return inline.slice(prefix.length);
  const index = argv.indexOf("--" + name);
  const nextArg = index >= 0 ? argv[index + 1] : undefined;
  if (nextArg !== undefined && !nextArg.startsWith("--")) return nextArg;
  return undefined;
}
/**
 * 參數：
 *   --dry-run                 （或環境變數 INDEXNOW_DRY_RUN=1）
 *   --urls=<逗號或空白分隔>    （或環境變數 INDEXNOW_URLS）
 *   --since-days=<N>          （或環境變數 INDEXNOW_SINCE_DAYS）
 *   --all                     （或環境變數 INDEXNOW_ALL=1）
 * 優先順序：--urls > --all > --since-days > auto
 */
export function parseCliOptions(
  argv: readonly string[],
  env: Record<string, string | undefined>,
): CliOptions {
  const dryRun = argv.includes("--dry-run") || env.INDEXNOW_DRY_RUN === "1";
  const urlsRaw = readOption(argv, "urls") ?? env.INDEXNOW_URLS ?? "";
  const urls = urlsRaw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  const all = argv.includes("--all") || env.INDEXNOW_ALL === "1";
  const sinceRaw = (readOption(argv, "since-days") ?? env.INDEXNOW_SINCE_DAYS ?? "").trim();
  const sinceDays =
    sinceRaw && Number.isInteger(Number(sinceRaw)) && Number(sinceRaw) > 0 ? Number(sinceRaw) : null;
  if (!urls.length && (urlsRaw.trim() || argv.some((arg) => /^--urls(?:=|$)/.test(arg)))) {
    throw new Error("--urls 需要完整網址");
  }
  if (!urls.length && !all && !sinceDays &&
      (sinceRaw || argv.some((arg) => /^--since-days(?:=|$)/.test(arg)))) {
    throw new Error("--since-days 需要正整數");
  }
  const mode: SubmitMode =
    urls.length > 0 ? "urls" : all ? "all" : sinceDays ? "since" : "auto";
  return { dryRun, mode, urls, sinceDays };
}
