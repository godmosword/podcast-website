import { describe, expect, it } from "vitest";
import {
  diffSitemaps,
  filterOfficialUrls,
  parseCliOptions,
  parseSitemap,
  recentByLastmod,
} from "./indexnow-sitemap";
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://carcarplayground.com</loc><lastmod>2026-12-17T07:59:35.585Z</lastmod></url>
<url><loc>https://carcarplayground.com/story/ep-1</loc><lastmod>2026-10-15</lastmod></url>
<url><loc>https://carcarplayground.com/topic/car</loc><lastmod>2026-10-26T11:47:25+08:00</lastmod></url>
<url><loc>https://carcarplayground.com/for-parents/play-map/ty-xpark</loc></url>
</urlset>`;
describe("parseSitemap", () => {
  it("讀出 loc 與 lastmod，沒有 lastmod 時為 null", () => {
    const entries = parseSitemap(xml);
    expect(entries).toHaveLength(4);
    expect(entries[3]).toEqual({
      loc: "https://carcarplayground.com/for-parents/play-map/ty-xpark",
      lastmod: null,
    });
  });
});
describe("diffSitemaps", () => {
  it("抓出新增、lastmod 改變與移除的網址", () => {
    const before = parseSitemap(xml);
    const after = [
      { loc: "https://carcarplayground.com", lastmod: "2026-12-17T07:59:35.585Z" },
      { loc: "https://carcarplayground.com/story/ep-1", lastmod: "2026-12-24" },
      { loc: "https://carcarplayground.com/newsletter/new", lastmod: "2026-12-24" },
    ];
    expect(diffSitemaps(before, after).sort()).toEqual(
      [
        "https://carcarplayground.com/story/ep-1",
        "https://carcarplayground.com/newsletter/new",
        "https://carcarplayground.com/topic/car",
        "https://carcarplayground.com/for-parents/play-map/ty-xpark",
      ].sort(),
    );
  });
});
describe("filterOfficialUrls", () => {
  it("只留正式網域，排除後台與 API，並去重", () => {
    const { accepted, rejected } = filterOfficialUrls([
      "https://carcarplayground.com",
      "https://carcarplayground.com/",
      "https://carcarplayground.com/story/ep-1",
      "https://carcarplayground.com/studio",
      "https://carcarplayground.com/studio/feedback",
      "https://carcarplayground.com/api/feedback",
      "https://podcast-website-mu.vercel.app/stories",
      "http://carcarplayground.com/stories",
      "not a url",
    ]);
    expect(accepted).toEqual([
      "https://carcarplayground.com",
      "https://carcarplayground.com/story/ep-1",
    ]);
    expect(rejected.map((r) => r.url)).toEqual([
      "https://carcarplayground.com/studio",
      "https://carcarplayground.com/studio/feedback",
      "https://carcarplayground.com/api/feedback",
      "https://podcast-website-mu.vercel.app/stories",
      "http://carcarplayground.com/stories",
      "not a url",
    ]);
  });
});
describe("recentByLastmod", () => {
  it("只列最近 N 天有 lastmod 的網址", () => {
    const now = Date.parse("2026-12-24T12:00:00+08:00");
    expect(recentByLastmod(parseSitemap(xml), 8, now)).toEqual(["https://carcarplayground.com"]);
  });
});
describe("parseCliOptions", () => {
  it("優先順序：urls > all > since-days > auto", () => {
    expect(parseCliOptions([], {}).mode).toBe("auto");
    expect(parseCliOptions(["--since-days=3"], {}).mode).toBe("since");
    expect(parseCliOptions(["--all", "--since-days=3"], {}).mode).toBe("all");
    expect(parseCliOptions(["--urls=https://carcarplayground.com/stories", "--all"], {}).mode).toBe("urls");
    expect(parseCliOptions(["--dry-run"], {}).dryRun).toBe(true);
    expect(
      parseCliOptions([], {
        INDEXNOW_URLS: "https://carcarplayground.com/a, https://carcarplayground.com/b",
      }).urls,
    ).toHaveLength(2);
  });
});

it("解碼 XML 實體並略過缺少 loc 的項目", () => {
  expect(parseSitemap("<url><loc> a?x=1&amp;y=2 </loc></url><url></url>"))
    .toEqual([{ loc: "a?x=1&y=2", lastmod: null }]);
});

it("新增或移除 lastmod 都算變更，相同 sitemap 不重送", () => {
  const entries = parseSitemap(xml);
  expect(diffSitemaps(entries, entries)).toEqual([]);
  const updated = entries.map((entry) => ({
    ...entry, lastmod: entry.lastmod ? null : "2026-12-24",
  }));
  expect(diffSitemaps(entries, updated)).toEqual(entries.map((entry) => entry.loc));
});

it("只有日期的 lastmod 以台北午夜為準，忽略無效日期及未來時間", () => {
  const entries = ["2026-12-24", "2026-12-23T15:59:59Z", "2026-12-25T00:00:01+08:00", "invalid"]
    .map((loc) => ({ loc, lastmod: loc }));
  expect(recentByLastmod(entries, 1, Date.parse("2026-12-25T00:00:00+08:00")))
    .toEqual(["2026-12-24"]);
});

it("移除 fragment 並阻擋相對路徑、編碼的後台路徑及帶帳密網址", () => {
  const origin = "https://carcarplayground.com";
  expect(filterOfficialUrls([
    origin + "/stories#first", origin + "/stories#last", "/stories",
    origin + "/%73tudio", origin + "/api%2Ffeedback", "https://user@carcarplayground.com/",
  ]).accepted).toEqual([origin + "/stories"]);
});

it("支援 Actions 輸入，無效的指定參數不會誤送基本集", () => {
  expect(parseCliOptions([], { INDEXNOW_DRY_RUN: "1", INDEXNOW_ALL: "1", INDEXNOW_SINCE_DAYS: "3" }))
    .toMatchObject({ dryRun: true, mode: "all" });
  expect(parseCliOptions(["--since-days", "2"], {}).sinceDays).toBe(2);
  expect(() => parseCliOptions(["--urls="], {})).toThrow();
  expect(() => parseCliOptions([], { INDEXNOW_SINCE_DAYS: "-1" })).toThrow();
});
