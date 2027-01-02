/**
 * 育兒文章文末的「推薦故事」：文章 slug → 集數 slug。
 *
 * 只放和文章內容直接相關的一集；沒列在這裡的文章不顯示這一區。
 * 另開一檔，不寫進 `data/parent-articles.ts`，同步方格子時才不會動到。
 */
export const PARENT_ARTICLE_STORIES: Readonly<Record<string, string>> = {
  // 文中寫的就是這一集：《小紅賽車好想生氣怎麼辦？》
  "vocus-6ad06360fd89780001c70f77": "ep-34",
};
