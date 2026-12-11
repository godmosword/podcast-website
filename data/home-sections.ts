/** 順序即首頁渲染順序（SiteHeader / SiteFooter 不在此列）。 */
export const HOME_SECTION_IDS = [
  "latestHero",
  // 「常聽的故事」由 storyFilter 排在選單與目錄之間（見 StoryFilter 的 beforeList）。
  "storyFilter",
] as const;

export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];
