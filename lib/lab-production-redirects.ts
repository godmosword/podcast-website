import appleSynced from "../data/apple-synced.json";
import { NEWSLETTERS } from "../data/newsletters";
import { PARENT_ARTICLES, type ParentArticle } from "../data/parent-articles";
import { PARENT_TRAVEL_ABROAD_ARTICLES } from "../data/parent-travel-abroad-articles";
import { manualStories } from "../data/stories";
import { officialReleaseManifest } from "./official-release";
import { OFFICIAL_SITE_ORIGIN } from "./site-edition";

/**
 * 實驗站 production 的固定網址 → 正式網域（308）。
 *
 * 只比對完整 host。正式網域、www、單次部署網址、分支預覽（`*-git-*`）、本機與 CI 都不轉。
 * Next 把 `has.host` 的 value 當成前後錨定的正規表示式，點號要跳脫。
 */
export const LAB_PRODUCTION_HOST = "podcast-website-mu.vercel.app";
export const LAB_PRODUCTION_HOST_PATTERN = "podcast-website-mu\\.vercel\\.app";

/**
 * 這些路徑留在實驗站：
 * - `studio`：節目數據頁。官網 build 會刪掉，轉過去是 404。
 * - `api`：工具與表單 API，不把實驗站的請求送到另一個 Vercel 專案。
 * - `_next`：留在實驗站的頁面要載這次 build 的 JS／CSS，不能改拿官網的雜湊檔。
 * - `en`：英文版。308 會被瀏覽器長期記住，太早轉的話，回滾後去過的人仍會被帶走。
 *   和 `EN_OFFICIAL_ENABLED` 無關，上線觀察期（M6）結束前不要拿掉。
 * - `sw.js`：service worker 腳本若被 308 到別的網域，瀏覽器會拒絕更新，舊的 worker 會在站內跟著轉址，網址列停在舊網址。
 */
export const LAB_REDIRECT_EXCLUDED_ROOTS = ["studio", "api", "en", "_next", "sw.js"] as const;

export type LabProductionRedirect = {
  source: string;
  has: { type: "host"; value: string }[];
  destination: string;
  permanent: true;
};

type SlugAssets = {
  slug: string;
  assets: readonly string[];
};

export type LabCatalog = {
  storySlugs: readonly string[];
  releasedStorySlugs: readonly string[];
  articles: readonly SlugAssets[];
  releasedArticleSlugs: readonly string[];
  newsletterSlugs: readonly string[];
  releasedNewsletterSlugs: readonly string[];
  travelArticles: readonly SlugAssets[];
  releasedTravelSlugs: readonly string[];
};

/** Next 自訂路由的 source 最長 4096；留一點給編譯後的跳脫字元。 */
const MAX_REDIRECT_SOURCE_LENGTH = 3500;

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 站內根相對路徑，不含開頭斜線。外連與空字串不算。 */
export function siteAssetPath(url: string | undefined): string | null {
  if (!url || !url.startsWith("/") || url.startsWith("//")) return null;
  const path = url.slice(1).split(/[?#]/, 1)[0];
  return path || null;
}

function articleAssets(article: ParentArticle): string[] {
  const urls = [
    article.coverImage,
    ...article.blocks.flatMap((block) => (block.type === "image" ? [block.src] : [])),
  ];
  return urls.flatMap((url) => {
    const path = siteAssetPath(url);
    return path ? [path] : [];
  });
}

/**
 * 實驗站有、發行清單沒有的路徑前綴（不含開頭斜線）。
 *
 * 這些路徑不轉址。308 會被瀏覽器長期記住：轉到 `/stories` 的話，集數上線後仍會停在列表；
 * 轉到同一路徑的話，上線前正式站是 404。留在實驗站（本來就是 noindex）兩邊都避開。
 * 已發行內容仍走同一路徑的 308，上線前後目標都對。
 */
export function unreleasedLabPathPrefixesFromCatalog(catalog: LabCatalog): string[] {
  const releasedStories = new Set(catalog.releasedStorySlugs);
  const releasedArticles = new Set(catalog.releasedArticleSlugs);
  const releasedNewsletters = new Set(catalog.releasedNewsletterSlugs);
  const releasedTravel = new Set(catalog.releasedTravelSlugs);
  const keptAssets = new Set<string>();

  for (const article of catalog.articles) {
    if (!releasedArticles.has(article.slug)) continue;
    for (const asset of article.assets) keptAssets.add(asset);
  }
  for (const article of catalog.travelArticles) {
    if (!releasedTravel.has(article.slug)) continue;
    for (const asset of article.assets) keptAssets.add(asset);
  }

  const prefixes: string[] = [];
  for (const slug of unique(catalog.storySlugs)) {
    if (!slug || releasedStories.has(slug)) continue;
    prefixes.push(`story/${slug}`, `stories/${slug}`);
  }
  for (const article of catalog.articles) {
    if (!article.slug || releasedArticles.has(article.slug)) continue;
    prefixes.push(`for-parents/articles/${article.slug}`);
    for (const asset of article.assets) {
      if (!keptAssets.has(asset)) prefixes.push(asset);
    }
  }
  for (const slug of unique(catalog.newsletterSlugs)) {
    if (!slug || releasedNewsletters.has(slug)) continue;
    prefixes.push(`newsletter/${slug}`);
  }
  for (const article of catalog.travelArticles) {
    if (!article.slug || releasedTravel.has(article.slug)) continue;
    prefixes.push(`for-parents/overseas-travel/${article.slug}`);
    for (const asset of article.assets) {
      if (!keptAssets.has(asset)) prefixes.push(asset);
    }
  }
  return unique(prefixes).sort((a, b) => a.localeCompare(b));
}

export function unreleasedLabPathPrefixes(): string[] {
  const manifest = officialReleaseManifest();
  return unreleasedLabPathPrefixesFromCatalog({
    storySlugs: [...manualStories.map((story) => story.slug), ...appleSynced.map((story) => story.slug)],
    releasedStorySlugs: manifest.stories,
    articles: PARENT_ARTICLES.map((article) => ({
      slug: article.slug,
      assets: articleAssets(article),
    })),
    releasedArticleSlugs: manifest.parentArticles,
    newsletterSlugs: NEWSLETTERS.map((issue) => issue.slug),
    releasedNewsletterSlugs: manifest.newsletters,
    travelArticles: PARENT_TRAVEL_ABROAD_ARTICLES.map((article) => ({
      slug: article.slug,
      assets: articleAssets(article),
    })),
    releasedTravelSlugs: manifest.travelAbroad,
  });
}

export function labProductionRedirectSource(
  unreleasedPrefixes: readonly string[] = unreleasedLabPathPrefixes(),
): string {
  const parts = [...LAB_REDIRECT_EXCLUDED_ROOTS, ...unreleasedPrefixes].map(
    (prefix) => `${escapeRegex(prefix)}(?:/|$)`,
  );
  const source = `/:path((?!${parts.join("|")}).*)`;
  if (source.length > MAX_REDIRECT_SOURCE_LENGTH) {
    throw new Error(
      `實驗站轉址規則太長（${source.length}），Next.js 的 source 上限是 4096。`,
    );
  }
  return source;
}

export function labProductionRedirects(
  unreleasedPrefixes?: readonly string[],
): LabProductionRedirect[] {
  return [
    {
      source: labProductionRedirectSource(unreleasedPrefixes),
      has: [{ type: "host", value: LAB_PRODUCTION_HOST_PATTERN }],
      destination: `${OFFICIAL_SITE_ORIGIN}/:path`,
      permanent: true,
    },
  ];
}

/**
 * `verify:geo-live` 若打固定網址，頁面會 308 到正式網域，檢查會誤判。
 * 實驗站改看該次部署的獨立網址，或非 production 分支的預覽網址。
 */
export function labAliasLiveCheckError(baseUrl: string): string | null {
  let hostname: string;
  try {
    hostname = new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (hostname !== LAB_PRODUCTION_HOST) return null;
  return [
    `錯誤：${LAB_PRODUCTION_HOST} 會永久轉址到 ${OFFICIAL_SITE_ORIGIN}，不能當作實驗站驗證目標。`,
    "請改用該次部署的獨立網址，或非 production 分支的預覽網址（主機名稱含 -git-）。",
  ].join("\n");
}
