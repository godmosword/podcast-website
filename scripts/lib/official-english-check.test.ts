import { describe, expect, it } from "vitest";
import { englishUrlLeak, officialEnglishProblems } from "./official-english-check";
import { LOCALE_INIT_SCRIPT } from "../../lib/i18n/locale";

const closedRedirects = [
  { source: "/en/story/:slug", destination: "/story/:slug", statusCode: 307 },
  { source: "/en/:rest*", destination: "/", statusCode: 307 },
];

describe("englishUrlLeak", () => {
  it.each([
    '<a href="/en">English</a>',
    '<a class="x" href="/en/stories">',
    '{"href":"/en/story/ep-4"}',
    '\\"href\\":\\"/en/about\\"',
    "<loc>https://carcarplayground.com/en</loc>",
    '<link rel="canonical" href="https://carcarplayground.com/en/stories"/>',
    '<link rel="alternate" hrefLang="en" href="https://example.com/x"/>',
  ])("抓得到 %s", (text) => expect(englishUrlLeak(text)).toBeTruthy());

  it.each([
    '<a href="/english">',
    '<a href="/stories">',
    '<html lang="en">',
    '<a href="https://www.who.int/en/news">',
    '{"href":"https://example.com/en"}',
    '<link rel="alternate" hrefLang="zh-Hant" href="https://carcarplayground.com/"/>',
    "<loc>https://carcarplayground.com/story/en-1</loc>",
    `<script>${LOCALE_INIT_SCRIPT}</script>`,
  ])("不誤判 %s", (text) => expect(englishUrlLeak(text)).toBeUndefined());
});

describe("officialEnglishProblems", () => {
  const home = ["index.html", "<html></html>"] as const;
  const clean = { routes: ["/", "/stories"], redirects: closedRedirects, pages: [home] };

  it("關閉：沒有路由、有 307、頁面乾淨才算過", () => {
    expect(officialEnglishProblems(clean, false)).toEqual([]);
    expect(officialEnglishProblems({ ...clean, routes: ["/en/stories"] }, false)).toHaveLength(1);
    expect(officialEnglishProblems({ ...clean, redirects: [] }, false)).toHaveLength(1);
    const permanent = closedRedirects.map((rule) => ({ ...rule, statusCode: 308 }));
    expect(officialEnglishProblems({ ...clean, redirects: permanent }, false)).toHaveLength(2);
    const pages = [home, ["about.html", '<a href="/en">']] as const;
    expect(officialEnglishProblems({ ...clean, pages }, false)).toEqual([
      expect.stringContaining("about.html"),
    ]);
    expect(officialEnglishProblems({ ...clean, pages: [] }, false)).toHaveLength(1);
  });

  it("打開：要有英文首頁，而且沒有殘留的轉址", () => {
    const open = { routes: ["/", "/en"], redirects: [], pages: [] };
    expect(officialEnglishProblems(open, true)).toEqual([]);
    expect(officialEnglishProblems({ ...open, redirects: closedRedirects }, true)).toHaveLength(2);
    expect(officialEnglishProblems({ ...open, routes: ["/"] }, true)).toHaveLength(1);
  });
});
