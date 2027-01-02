import { PARENT_ARTICLES, type ParentArticle } from "../../data/parent-articles";
import { PARENT_TRAVEL_ABROAD_ARTICLES } from "../../data/parent-travel-abroad-articles";
import { filterReleased } from "../official-release";

// `next.config.ts` 會載入轉址。設定檔編譯不會套 `@/`，所以這個檔用相對路徑。

const SECTION_HREF = "/for-parents/overseas-travel";
const LEGACY_HREF = "/for-parents/travel-abroad";

/** 列表導言，具體說明目前收錄的名古屋、北陸與小松之杜親子旅遊紀錄。 */
export const TRAVEL_ABROAD_LEDE =
  "親子國外旅遊筆記：從名古屋、北陸行程，到小松之杜近看大型工程車、帶孩子操作小型挖土機的經驗。";

function assertDistinctFromParentArticles(): void {
  const slugs = new Set(PARENT_ARTICLES.map((article) => article.slug));
  const urls = new Set(PARENT_ARTICLES.map((article) => article.sourceUrl));
  for (const article of PARENT_TRAVEL_ABROAD_ARTICLES) {
    if (slugs.has(article.slug) || urls.has(article.sourceUrl)) {
      throw new Error(`國外旅遊與育兒文章重複：${article.slug}`);
    }
  }
}

assertDistinctFromParentArticles();

function releasedTravelArticles(): readonly ParentArticle[] {
  return filterReleased(PARENT_TRAVEL_ABROAD_ARTICLES, "travelAbroad");
}

/** 閱讀順序與陣列相同（同步由舊到新附加）。官網再依發行清單篩。 */
export function listTravelAbroadArticles(): readonly ParentArticle[] {
  return releasedTravelArticles();
}

/** 發布日新的在前；同一天陣列裡較後面的在前。 */
export function travelAbroadArticlesByRecency(
  articles: readonly ParentArticle[],
): readonly ParentArticle[] {
  return articles
    .map((article, index) => ({ article, index }))
    .sort(
      (left, right) =>
        right.article.publishedAt.localeCompare(left.article.publishedAt) ||
        right.index - left.index,
    )
    .map(({ article }) => article);
}

/** 列表頁用正式資料，依發布日新到舊。 */
export function listTravelAbroadArticlesByRecency(): readonly ParentArticle[] {
  return travelAbroadArticlesByRecency(releasedTravelArticles());
}

export function getTravelAbroadArticle(slug: string): ParentArticle | undefined {
  return releasedTravelArticles().find((article) => article.slug === slug);
}

export function travelAbroadIndexPath(): string {
  return SECTION_HREF;
}

export function travelAbroadArticlePath(slug: string): string {
  return `${SECTION_HREF}/${slug}`;
}

export function travelAbroadNeighbors(slug: string): {
  previous: ParentArticle | null;
  next: ParentArticle | null;
} {
  const articles = releasedTravelArticles();
  const index = articles.findIndex((article) => article.slug === slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: articles[index - 1] ?? null,
    next: articles[index + 1] ?? null,
  };
}

/**
 * 文章只住在一個網址。舊網址永久轉到現在的區，避免搬走之後還能從兩邊讀到，
 * 或是舊連結變成 404。
 */
export function travelAbroadLocationRedirects(): Array<{
  source: string;
  destination: string;
  permanent: boolean;
}> {
  return [
    ...PARENT_TRAVEL_ABROAD_ARTICLES.map((article) => ({
      source: `/for-parents/articles/${article.slug}`,
      destination: travelAbroadArticlePath(article.slug),
      permanent: true,
    })),
    ...PARENT_ARTICLES.map((article) => ({
      source: `${LEGACY_HREF}/${article.slug}`,
      destination: `/for-parents/articles/${article.slug}`,
      permanent: true,
    })),
    ...PARENT_ARTICLES.map((article) => ({
      source: `${SECTION_HREF}/${article.slug}`,
      destination: `/for-parents/articles/${article.slug}`,
      permanent: true,
    })),
    { source: LEGACY_HREF, destination: SECTION_HREF, permanent: true },
    {
      source: `${LEGACY_HREF}/:slug`,
      destination: `${SECTION_HREF}/:slug`,
      permanent: true,
    },
  ];
}
