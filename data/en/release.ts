import { getSiteEdition, type SiteEdition } from "../../lib/site-edition";

/**
 * 英文版 `/en` 在正式站的發行開關。負責人 2027-01-01 決定打開。
 * 要把英文版從正式站拿下來，改回 `false` 再重新發行。
 *
 * 關閉時，正式站的 build 會刪掉 `app/en`，`/en/*` 用 307 轉到對應的中文頁，
 * sitemap、hreflang 與語言入口都不輸出。實驗站與本機不受影響，一直看得到。
 * 規格見 docs/plans/2026-12-22-english-edition.md 4.6。
 */
export const EN_OFFICIAL_ENABLED: boolean = true;

/** 這次 build 要不要輸出英文版：不是正式站，或開關已打開。 */
export function isEnglishSiteVisible(
  edition: SiteEdition = getSiteEdition(),
  officialEnabled: boolean = EN_OFFICIAL_ENABLED,
): boolean {
  return edition !== "official" || officialEnabled;
}
