import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import appleSynced from "../../data/apple-synced.json";
import { getCatalogStories } from "../../data/content";
import { NEWSLETTERS } from "../../data/newsletters";
import { PARENT_ARTICLES } from "../../data/parent-articles";
import { PARENT_TRAVEL_ABROAD_ARTICLES } from "../../data/parent-travel-abroad-articles";
import { manualStories } from "../../data/stories";
import nextConfig from "../../next.config";
import { officialAliasRedirects } from "./official-alias-redirects";
import { officialReleaseManifest } from "../official-release";
import { OFFICIAL_SITE_ORIGIN } from "../site-edition";
import {
  LAB_PRODUCTION_HOST,
  LAB_REDIRECT_EXCLUDED_ROOTS,
  labAliasLiveCheckError,
  labProductionRedirects,
  type LabProductionRedirect,
  unreleasedLabPathPrefixes,
  unreleasedLabPathPrefixesFromCatalog,
} from "./lab-production-redirects";

const require = createRequire(import.meta.url);
const { pathToRegexp } = require("next/dist/compiled/path-to-regexp") as {
  pathToRegexp: (path: string) => RegExp;
};

/** 對齊 Next：host 去 port、轉小寫，再套 `^value$`；查詢字串原樣接到目的地。 */
function redirectLocation(
  rules: readonly LabProductionRedirect[],
  host: string,
  pathname: string,
  search = "",
): string | null {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  for (const rule of rules) {
    const hostPattern = rule.has[0]?.value;
    if (!hostPattern || !new RegExp(`^${hostPattern}$`).test(hostname)) continue;
    const match = pathname.match(pathToRegexp(rule.source));
    if (!match) continue;
    const captured = match[1] ?? "";
    expect(rule.destination).toBe(`${OFFICIAL_SITE_ORIGIN}/:path`);
    expect(rule.permanent).toBe(true);
    return `${OFFICIAL_SITE_ORIGIN}/${captured}${search}`;
  }
  return null;
}

const rules = labProductionRedirects();

describe("labProductionRedirects", () => {
  it("舊網址的首頁、單集與查詢字串轉到正式網域同一路徑", () => {
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/")).toBe(`${OFFICIAL_SITE_ORIGIN}/`);
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/story/ep-37")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/story/ep-37`,
    );
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/story/ep-37/play", "?utm=old")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/story/ep-37/play?utm=old`,
    );
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST.toUpperCase(), "/stories")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/stories`,
    );
    expect(redirectLocation(rules, `${LAB_PRODUCTION_HOST}:443`, "/feed.xml")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/feed.xml`,
    );
  });

  it.each([
    ["正式網域", "carcarplayground.com"],
    ["www", "www.carcarplayground.com"],
    ["實驗站單次部署", "podcast-website-abc123xyz-mu.vercel.app"],
    ["實驗站分支預覽", "podcast-website-git-main-mu.vercel.app"],
    ["官網固定網址", "podcast-website-official.vercel.app"],
    ["本機", "localhost"],
    ["本機埠", "localhost:3000"],
    ["點號被當成萬用字元的網址", "podcast-website-muxvercel.app"],
    ["多一層子網域", `foo.${LAB_PRODUCTION_HOST}`],
  ])("不轉址：%s", (_label, host) => {
    expect(redirectLocation(rules, host, "/")).toBeNull();
    expect(redirectLocation(rules, host, "/story/ep-37", "?utm=old")).toBeNull();
  });

  it.each([
    "/studio",
    "/studio/feedback",
    "/api",
    "/api/subscribe",
    "/api/studio/feedback",
    "/en",
    "/en/stories",
    "/en/story/ep-4/play",
    "/_next/static/chunks/app.js",
    "/sw.js",
  ])("排除的路徑不轉址：%s", (pathname) => {
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, pathname)).toBeNull();
  });

  it("排除根路徑不會誤傷相近的網址", () => {
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/stories")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/stories`,
    );
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/apricot")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/apricot`,
    );
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/english")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/english`,
    );
    expect(redirectLocation(rules, LAB_PRODUCTION_HOST, "/sw.jsx")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/sw.jsx`,
    );
  });

  it("還沒進發行清單的集數、素材與文章不轉；較長的集數編號仍轉", () => {
    const excluded = labProductionRedirects([
      "story/ep-1",
      "stories/ep-1",
      "story/ep-99",
      "stories/ep-99",
      "for-parents/articles/draft",
      "parent-articles/draft.webp",
    ]);
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-1")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-1/play")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-1/transcript.vtt")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/stories/ep-1/audio.mp3")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-10")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/story/ep-10`,
    );
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/stories/ep-10/01.jpg")).toBe(
      `${OFFICIAL_SITE_ORIGIN}/stories/ep-10/01.jpg`,
    );
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-99")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/story/ep-99/play")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/for-parents/articles/draft")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/parent-articles/draft.webp")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/studio")).toBeNull();
    expect(redirectLocation(excluded, LAB_PRODUCTION_HOST, "/")).toBe(`${OFFICIAL_SITE_ORIGIN}/`);
  });

  it("目錄與發行清單不一致時才排除該路徑", () => {
    const prefixes = new Set(unreleasedLabPathPrefixes());
    const manifest = officialReleaseManifest();
    for (const story of getCatalogStories()) {
      const missing = !manifest.stories.includes(story.slug);
      expect(prefixes.has(`story/${story.slug}`), story.slug).toBe(missing);
      expect(prefixes.has(`stories/${story.slug}`), story.slug).toBe(missing);
    }
    for (const article of PARENT_ARTICLES) {
      expect(prefixes.has(`for-parents/articles/${article.slug}`)).toBe(
        !manifest.parentArticles.includes(article.slug),
      );
    }
    for (const issue of NEWSLETTERS) {
      expect(prefixes.has(`newsletter/${issue.slug}`)).toBe(
        !manifest.newsletters.includes(issue.slug),
      );
    }
    for (const article of PARENT_TRAVEL_ABROAD_ARTICLES) {
      expect(prefixes.has(`for-parents/overseas-travel/${article.slug}`)).toBe(
        !manifest.travelAbroad.includes(article.slug),
      );
    }
  });

  it("故事 slug 來源與目錄一致，沒有第三份清單", () => {
    const fromCatalog = [...new Set(getCatalogStories().map((story) => story.slug))].sort();
    const fromSources = [
      ...new Set([
        ...manualStories.map((story) => story.slug),
        ...appleSynced.map((story) => story.slug),
      ]),
    ].sort();
    expect(fromSources).toEqual(fromCatalog);
  });

  it("未發行文章自己的圖不轉，和已發行文章共用的圖仍轉", () => {
    expect(
      unreleasedLabPathPrefixesFromCatalog({
        storySlugs: ["ep-43"],
        releasedStorySlugs: [],
        articles: [
          {
            slug: "kept",
            assets: ["parent-articles/shared.webp", "parent-articles/kept.webp"],
          },
          {
            slug: "draft",
            assets: ["parent-articles/shared.webp", "parent-articles/draft.webp"],
          },
        ],
        releasedArticleSlugs: ["kept"],
        newsletterSlugs: ["2026-12-01"],
        releasedNewsletterSlugs: [],
        travelArticles: [{ slug: "trip", assets: ["parent-articles/trip.webp"] }],
        releasedTravelSlugs: [],
      }),
    ).toEqual([
      "for-parents/articles/draft",
      "for-parents/overseas-travel/trip",
      "newsletter/2026-12-01",
      "parent-articles/draft.webp",
      "parent-articles/trip.webp",
      "stories/ep-43",
      "story/ep-43",
    ]);
  });

  it("固定排除的根路徑都在規則裡", () => {
    for (const root of LAB_REDIRECT_EXCLUDED_ROOTS) {
      expect(rules[0]?.source).toContain(root === "sw.js" ? "sw\\.js(?:/|$)" : `${root}(?:/|$)`);
    }
  });

  it("next.config 把它放在官網別名轉址後面，其他路徑轉址之前", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects?.[0]).toEqual(officialAliasRedirects()[0]);
    expect(redirects?.[1]).toEqual(rules[0]);
  });

  it("verify:geo-live 拒絕把固定網址當實驗站", () => {
    expect(labAliasLiveCheckError(`https://${LAB_PRODUCTION_HOST}`)).toContain(OFFICIAL_SITE_ORIGIN);
    expect(labAliasLiveCheckError(`https://${LAB_PRODUCTION_HOST}/story/ep-37`)).toContain(
      "獨立網址",
    );
    expect(labAliasLiveCheckError(OFFICIAL_SITE_ORIGIN)).toBeNull();
    expect(labAliasLiveCheckError("https://podcast-website-git-feature-mu.vercel.app")).toBeNull();
    expect(labAliasLiveCheckError("not a url")).toBeNull();
  });
});
