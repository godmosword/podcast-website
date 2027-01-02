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
    style,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
  }) => (
    <a href={href} className={className} style={style}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    sizes,
    className,
  }: {
    src: string;
    alt: string;
    sizes?: string;
    className?: string;
  }) => (
    // StoryImage 經 next/image；測 sizes 是否傳到 img
    // eslint-disable-next-line @next/next/no-img-element -- 測試 mock，非 runtime
    <img src={src} alt={alt} sizes={sizes} className={className} />
  ),
}));

vi.mock("@/components/story/StoryProgressBadge", () => ({
  default: () => null,
}));

const listStory: Story = {
  kind: "story",
  slug: "ep-1",
  title: "測試故事",
  date: "2026-01-01",
  emoji: "🚗",
  color: "#ff8866",
  ep: 1,
  vehicle: "消防車",
  audio: "/audio/ep-1.mp3",
  pageCount: 8,
};

describe("StoryCard", () => {
  test("單圖集標「封面＋字幕」，多圖集不標；精簡列表（hideMeta）也照標", async () => {
    const { default: StoryCard } = await import("./StoryCard");

    const multi = renderToStaticMarkup(<StoryCard story={listStory} />);
    const single = renderToStaticMarkup(<StoryCard story={{ ...listStory, pageCount: 1 }} />);
    const compact = renderToStaticMarkup(
      <StoryCard story={{ ...listStory, pageCount: 1 }} hideMeta />,
    );

    expect(multi).not.toContain("封面＋字幕");
    expect(single).toContain("封面＋字幕");
    expect(compact).toContain("封面＋字幕");
  });

  test("列表 variant 的封面 sizes 對齊 96px 縮圖", async () => {
    const { default: StoryCard } = await import("./StoryCard");

    const html = renderToStaticMarkup(<StoryCard story={listStory} />);

    expect(html).toContain('sizes="(max-width: 480px) 120px, 96px"');
    expect(html).not.toContain("46vw");
  });

  test("目錄卡用較大的桌機 sizes，且不靠 grid variant class", async () => {
    const { default: StoryCard } = await import("./StoryCard");
    const { STORIES_CATALOG_COVER_SIZES } = await import("@/lib/story/stories-view");

    const html = renderToStaticMarkup(
      <StoryCard story={listStory} catalog />,
    );

    expect(html).toContain(`sizes="${STORIES_CATALOG_COVER_SIZES}"`);
    expect(html).not.toContain("cardGrid");
  });

  test("目錄卡顯示時長，和單集頁一樣用「時長」", async () => {
    const { default: StoryCard } = await import("./StoryCard");
    const html = renderToStaticMarkup(
      <StoryCard story={{ ...listStory, duration: "9:38" }} catalog hideMeta />,
    );
    expect(html).toContain("時長 9:38");
  });

  test("單集接著聽關掉捲動進場，避免透明卡片變成空白", async () => {
    const { default: StoryCard } = await import("./StoryCard");
    const html = renderToStaticMarkup(
      <StoryCard story={listStory} scrollEnter={false} />,
    );
    expect(html).not.toContain("scrollEnter");
  });
});
