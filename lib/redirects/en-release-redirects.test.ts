import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { EN_OFFICIAL_ENABLED, isEnglishSiteVisible } from "../../data/en/release";
import { englishClosedRedirects } from "./en-release-redirects";
import { counterpartPath } from "../i18n/locale";

const require = createRequire(import.meta.url);
const { compile, match } = require("next/dist/compiled/path-to-regexp") as {
  compile: (path: string) => (params: object) => string;
  match: (path: string) => (pathname: string) => false | { params: object };
};

/** 依序比對，第一條命中就轉址，和 Next 的行為一致。 */
function destinationOf(pathname: string): string | null {
  for (const rule of englishClosedRedirects(false)) {
    const hit = match(rule.source)(pathname);
    if (hit) return compile(rule.destination)(hit.params);
  }
  return null;
}

describe("英文版發行開關", () => {
  it("只有正式站看開關，實驗站與本機一直輸出", () => {
    expect(isEnglishSiteVisible("official", false)).toBe(false);
    expect(isEnglishSiteVisible("official", true)).toBe(true);
    expect(isEnglishSiteVisible("lab", false)).toBe(true);
    expect(isEnglishSiteVisible("current", false)).toBe(true);
    expect(isEnglishSiteVisible("official")).toBe(EN_OFFICIAL_ENABLED);
  });

  it("打開時沒有轉址；關閉時全部是 307，不用會被瀏覽器記住的 308", () => {
    expect(englishClosedRedirects(true)).toEqual([]);
    const closed = englishClosedRedirects(false);
    expect(closed.length).toBeGreaterThan(0);
    expect(closed.every((rule) => rule.permanent === false)).toBe(true);
  });

  it.each([
    "/en",
    "/en/stories",
    "/en/characters",
    "/en/about",
    "/en/story/ep-4",
    "/en/nope",
    "/en/games/candy-match",
    "/en/stories/extra",
  ])("%s 轉到和「中文」連結相同的頁面", (path) => {
    expect(destinationOf(path)).toBe(counterpartPath(path));
  });

  it("播放頁轉到同一集的中文播放頁", () => {
    expect(destinationOf("/en/story/ep-4/play")).toBe("/story/ep-4/play");
  });

  it("不碰中文路徑與長得像的網址", () => {
    for (const path of ["/", "/stories", "/english", "/enx/stories"]) {
      expect(destinationOf(path), path).toBeNull();
    }
  });
});
