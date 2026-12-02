import { describe, expect, it } from "vitest";
import { allVehicles, storiesByNewest } from "@/data/content";
import { STORY_FINDER_THEMES } from "@/data/episode-themes";
import { storiesCatalogSummary } from "./stories-geo";

describe("storiesCatalogSummary", () => {
  it("含目錄計數，並說明繁體中文與約 3–7 歲", () => {
    const stories = storiesByNewest();
    const themeCount = STORY_FINDER_THEMES.length;
    const vehicleCount = allVehicles().length;
    const summary = storiesCatalogSummary(stories, themeCount, vehicleCount);

    expect(summary).toBe(
      `這頁收錄車車遊樂園全部 ${stories.length} 則看圖聽故事，是給約 3–7 歲孩子的繁體中文 Podcast，可依 ${vehicleCount} 種車車或 ${themeCount} 個精選成長主題篩選；適合找最新集、整理收藏，或訂閱 Spotify／Apple Podcasts 追新集。`,
    );
  });
});
