import { counterpartPath, localePath } from "./locale";

/** 中英都有的固定頁，寫中文路徑。 */
const PAIRED_STATIC_PATHS = ["/", "/stories", "/characters", "/about"] as const;

type EnglishOutput = {
  /** 這次 build 有沒有輸出英文版，見 `isEnglishSiteVisible`。 */
  visible: boolean;
  /** 有英文版的集數。 */
  slugs: readonly string[];
};

/** sitemap 要加的英文路徑；英文版沒有輸出時是空的。播放頁是 noindex，不列。 */
export function englishSitemapPaths({ visible, slugs }: EnglishOutput): string[] {
  if (!visible) return [];
  return [
    ...PAIRED_STATIC_PATHS.map((path) => localePath("en", path)),
    ...slugs.map((slug) => localePath("en", `/story/${slug}`)),
  ];
}

/**
 * hreflang（`alternates.languages`）。中英成對頁面共用，傳中文路徑；`x-default` 指中文。
 * 英文版沒有輸出、或這一頁沒有英文版時回 `undefined`，不能只有單向連結。
 */
export function languageAlternates(
  zhPath: string,
  { visible, slugs }: EnglishOutput,
): { "zh-Hant": string; en: string; "x-default": string } | undefined {
  if (!visible) return undefined;
  const enPath = counterpartPath(zhPath, slugs);
  // 沒有英文版的頁面會被 counterpartPath 帶到列表或首頁，換回來就對不上。
  if (counterpartPath(enPath) !== zhPath) return undefined;
  return { "zh-Hant": zhPath, en: enPath, "x-default": zhPath };
}
