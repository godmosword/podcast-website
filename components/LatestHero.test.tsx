import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import type { Story } from "@/data/content";

vi.stubGlobal("React", React);

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("./StoryImage", () => ({
  default: ({ priority, sizes }: { priority?: boolean; sizes?: string }) => (
    <span data-priority={priority ? "high" : "auto"} data-sizes={sizes} />
  ),
}));

const story: Story = {
  kind: "story",
  slug: "ep-26",
  title: "測試最新集",
  date: "2026-08-01",
  emoji: "🚗",
  color: "#7c5cbf",
  ep: 26,
  vehicle: "其他",
  audio: "/audio/ep-26.mp3",
  pageCount: 1,
};

describe("LatestHero", () => {
  test("預設封面不優先下載（同一頁只能有一張優先的大圖）", async () => {
    const { default: LatestHero } = await import("./LatestHero");
    const html = renderToStaticMarkup(<LatestHero story={story} />);
    expect(html).toContain('data-priority="auto"');
    expect(html).not.toContain('data-priority="high"');
  });

  test("單圖集在緞帶旁標「封面＋字幕」，多圖集不標", async () => {
    const { default: LatestHero } = await import("./LatestHero");
    expect(renderToStaticMarkup(<LatestHero story={story} />)).toContain("封面＋字幕");
    expect(
      renderToStaticMarkup(<LatestHero story={{ ...story, pageCount: 12 }} />),
    ).not.toContain("封面＋字幕");
  });

  test("封面 sizes 跟版面走：手機並置時只佔約四成寬，不下載整個螢幕寬的圖", async () => {
    const { default: LatestHero, LATEST_HERO_COVER_SIZES } = await import("./LatestHero");
    expect(LATEST_HERO_COVER_SIZES).toBe("(max-width: 767px) 40vw, (max-width: 979px) 50vw, 640px");
    const html = renderToStaticMarkup(<LatestHero story={story} />);
    expect(html).toContain(`data-sizes="${LATEST_HERO_COVER_SIZES}"`);
  });

  test("priority：封面是第一屏最大的圖時優先下載（/stories）", async () => {
    const { default: LatestHero } = await import("./LatestHero");
    const html = renderToStaticMarkup(<LatestHero story={story} priority />);
    expect(html).toContain('data-priority="high"');
  });
});

describe("LatestHero.module.css 摘要 clamp 契約", () => {
  const css = readFileSync(
    join(import.meta.dirname, "LatestHero.module.css"),
    "utf8",
  );

  test(".summary 三行 clamp 三件齊全", () => {
    expect(css).toMatch(/display:\s*-webkit-box/);
    expect(css).toMatch(/-webkit-line-clamp:\s*3|line-clamp:\s*3/);
    expect(css).toMatch(/overflow:\s*hidden/);
  });

  test("手機（<768）封面與文案並置；≤480 才縮字階與摘要（看板 3-3：找故事要進第一屏）", () => {
    const block = (query: string) =>
      (css.match(new RegExp(`@media \\(${query}\\) \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
    const mobile = block("max-width: 767px");
    expect(mobile).toMatch(/\.hero \{[^}]*display:\s*grid/);
    expect(mobile).toMatch(/grid-template-columns:\s*clamp\(104px, calc\(58% - 44px\), 200px\) minmax\(0, 1fr\)/);
    expect(mobile).toMatch(/\.topRow \{[^}]*grid-column:\s*1 \/ -1/);
    expect(mobile).not.toMatch(/\.title|\.summary/);
    const narrow = block("max-width: 480px");
    expect(narrow).toMatch(/\.title \{[^}]*font-size:\s*var\(--fs-h3\)/);
    expect(narrow).toMatch(/\.summary \{[^}]*-webkit-line-clamp:\s*2/);
    // 沒有標點的標題加 keep-all 會只斷在最後一個字前。
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/keep-all/);
  });
});
