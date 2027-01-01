import { describe, expect, it } from "vitest";
import { getCatalogStories } from "@/data/content";
import { staleEnglishStories } from "@/data/en/catalog";
import { ENGLISH_STORIES } from "@/data/en/stories";
import { englishHashes, englishStatus } from "./english-content";

describe("英文版有沒有跟上", () => {
  it("從原始碼讀到的清單和真的英文稿一致", () => {
    expect([...englishHashes()]).toEqual(ENGLISH_STORIES.map((entry) => [entry.slug, entry.sourceHash]));
  });

  it("沒寫是 missing，中文改過是 stale，和網站用的判斷一致", () => {
    const story = getCatalogStories().find((item) => item.slug === "ep-4")!;
    expect(englishStatus(story, new Map())).toBe("missing");
    expect(englishStatus({ ...story, title: `${story.title}改` })).toBe("stale");
    const stale = getCatalogStories().filter((item) => englishStatus(item) === "stale");
    expect(stale.map((item) => item.slug).sort()).toEqual(staleEnglishStories().sort());
  });
});
