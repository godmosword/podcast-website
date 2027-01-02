import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import type { Story } from "@/data/content";
import { FALLBACK_VEHICLE } from "@/lib/story/story-vehicle";
import StoryMeta from "./StoryMeta";

const TAG_ROW = 'data-testid="story-meta-tags"';

const base: Story = {
  kind: "story",
  slug: "ep-1",
  title: "測試故事",
  date: "2026-01-01",
  emoji: "🚗",
  color: "#ff8866",
  ep: 1,
  vehicle: "消防車",
  audio: "/audio/ep-1.mp3",
  pageCount: 1,
};

describe("StoryMeta 標籤列", () => {
  test("有車種時畫車種 chip 與主題 tag", () => {
    const html = renderToStaticMarkup(
      <StoryMeta story={{ ...base, tags: ["勇敢"] }} />,
    );
    expect(html).toContain(TAG_ROW);
    expect(html).toContain("消防車");
    expect(html).toContain("勇敢");
  });

  test("車種是資料預設值時不畫車種 chip，主題 tag 照畫", () => {
    const html = renderToStaticMarkup(
      <StoryMeta story={{ ...base, vehicle: FALLBACK_VEHICLE, tags: ["好習慣"] }} />,
    );
    expect(html).toContain(TAG_ROW);
    expect(html).not.toContain(FALLBACK_VEHICLE);
    expect(html).toContain("好習慣");
  });

  test("車種是預設值又沒有主題 tag 時，標籤列容器整個不出現", () => {
    for (const tags of [[], undefined]) {
      const html = renderToStaticMarkup(
        <StoryMeta story={{ ...base, vehicle: FALLBACK_VEHICLE, tags }} />,
      );
      expect(html).not.toContain(TAG_ROW);
      expect(html).not.toContain(FALLBACK_VEHICLE);
      expect(html).toContain("EP 1");
    }
  });

  test("有真的車種、沒有主題 tag 時仍畫車種 chip", () => {
    const html = renderToStaticMarkup(
      <StoryMeta story={{ ...base, tags: [] }} />,
    );
    expect(html).toContain(TAG_ROW);
    expect(html).toContain("消防車");
  });

  test("showTags=false 時本來就不畫標籤列", () => {
    const html = renderToStaticMarkup(
      <StoryMeta story={{ ...base, tags: ["勇敢"] }} showTags={false} />,
    );
    expect(html).not.toContain(TAG_ROW);
    expect(html).not.toContain("消防車");
  });
});
