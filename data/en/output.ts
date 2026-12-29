import "server-only";
import type { Metadata } from "next";
import { languageAlternates } from "@/lib/i18n/seo";
import { englishStories } from "./catalog";
import { isEnglishSiteVisible } from "./release";

/** 這次 build 有英文版的集數；英文版沒有輸出時是 `undefined`，語言入口就不出現。 */
export function visibleEnglishSlugs(): string[] | undefined {
  return isEnglishSiteVisible() ? englishStories().map(({ slug }) => slug) : undefined;
}

/** 成對頁面的 `alternates`。`zhPath` 傳中文路徑，中英兩頁給同一個值，hreflang 才會雙向。 */
export function pairedAlternates(
  canonical: string,
  zhPath: string,
): NonNullable<Metadata["alternates"]> {
  const slugs = visibleEnglishSlugs();
  const languages = languageAlternates(zhPath, { visible: slugs !== undefined, slugs: slugs ?? [] });
  return languages ? { canonical, languages } : { canonical };
}
