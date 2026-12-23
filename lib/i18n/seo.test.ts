import { describe, expect, it } from "vitest";
import { englishSitemapPaths, languageAlternates } from "./seo";

const open = { visible: true, slugs: ["ep-4"] };
const closed = { visible: false, slugs: ["ep-4"] };

describe("英文 sitemap 路徑", () => {
  it("開關打開：四個固定頁加上有英文的集數，不含播放頁", () => {
    expect(englishSitemapPaths(open)).toEqual([
      "/en",
      "/en/stories",
      "/en/characters",
      "/en/about",
      "/en/story/ep-4",
    ]);
  });

  it("開關關閉：一筆都沒有", () => {
    expect(englishSitemapPaths(closed)).toEqual([]);
  });
});

describe("hreflang", () => {
  it("開關打開：成對頁面互指，x-default 指中文", () => {
    expect(languageAlternates("/", open)).toEqual({
      "zh-Hant": "/",
      en: "/en",
      "x-default": "/",
    });
    expect(languageAlternates("/story/ep-4", open)).toEqual({
      "zh-Hant": "/story/ep-4",
      en: "/en/story/ep-4",
      "x-default": "/story/ep-4",
    });
  });

  it("沒有英文版的頁面不加，避免單向連結", () => {
    for (const path of ["/story/ep-7", "/games", "/for-parents/play-map", "/story/ep-4/play"]) {
      expect(languageAlternates(path, open), path).toBeUndefined();
    }
  });

  it("開關關閉：一律不加", () => {
    for (const path of ["/", "/stories", "/story/ep-4"]) {
      expect(languageAlternates(path, closed), path).toBeUndefined();
    }
  });
});
