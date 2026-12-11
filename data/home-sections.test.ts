import { describe, expect, it } from "vitest";
import { HOME_SECTION_IDS } from "./home-sections";

describe("home-sections", () => {
  // 「常聽的故事」改由 storyFilter 排在選單與目錄之間（看板 3-3）：它在 hydration 後才出現，
  // 排在選單上面會把已經在第一屏的選單整排往下推。
  it("只剩最新一集與找故事兩段", () => {
    expect(HOME_SECTION_IDS).toEqual(["latestHero", "storyFilter"]);
  });
});
