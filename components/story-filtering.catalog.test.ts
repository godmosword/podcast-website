import { describe, expect, it } from "vitest";
import { storiesByNewest } from "@/data/content";
import { EPISODE_THEMES, STORY_FINDER_THEMES } from "@/data/episode-themes";
import { filterStories } from "./story-filtering";

describe("filterStories 目錄計數", () => {
  const stories = storiesByNewest();

  it("未篩選時包含最新一集，則數等於目錄", () => {
    const filtered = filterStories(stories, { vehicle: null, tag: null });
    expect(filtered.map((story) => story.slug)).toEqual(
      stories.map((story) => story.slug),
    );
  });

  it("成長勇氣也列出 EP 6、EP 27，兩集仍留在原本的主題", () => {
    const slugsFor = (tag: string) =>
      filterStories(stories, { vehicle: null, tag }).map((story) => story.slug);
    expect(slugsFor("成長勇氣")).toEqual(expect.arrayContaining(["ep-6", "ep-27"]));
    expect(slugsFor("交友與合作助人")).toContain("ep-6");
    expect(slugsFor("情緒管理")).toContain("ep-27");
  });

  it("每個主題的則數等於該主題的集數", () => {
    for (const tag of STORY_FINDER_THEMES) {
      const expected = stories
        .filter((story) =>
          EPISODE_THEMES.some(
            (row) => row.slug === story.slug && (row.theme === tag || row.alsoTheme === tag),
          ),
        )
        .map((story) => story.slug);
      const filtered = filterStories(stories, { vehicle: null, tag }).map(
        (story) => story.slug,
      );
      expect(filtered, tag).toEqual(expected);
      expect(expected.length).toBeGreaterThan(0);
    }
  });
});
