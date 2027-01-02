import { describe, expect, it } from "vitest";
import { getStories } from "@/data/content";
import { isPictureBookStory } from "@/lib/story/picture-books";
import { COVER_ONLY_LABEL, isCoverOnlyStory } from "@/lib/story/story-format";

describe("isCoverOnlyStory", () => {
  it("只有一張圖（或沒有）才算單圖集", () => {
    expect(isCoverOnlyStory({ pageCount: 1 })).toBe(true);
    expect(isCoverOnlyStory({ pageCount: 0 })).toBe(true);
    expect(isCoverOnlyStory({ pageCount: 2 })).toBe(false);
  });

  it("和繪本頁的界線互補：每一集只會落在其中一邊", () => {
    for (const story of getStories()) {
      expect(isCoverOnlyStory(story)).toBe(!isPictureBookStory(story));
    }
  });

  it("標籤文字固定", () => {
    expect(COVER_ONLY_LABEL).toBe("封面＋字幕");
  });
});
