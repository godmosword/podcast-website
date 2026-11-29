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
  default: ({ priority }: { priority?: boolean }) => (
    <span data-priority={priority ? "high" : "auto"} />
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
});
