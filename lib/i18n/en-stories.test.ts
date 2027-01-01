import { describe, expect, it } from "vitest";
import { getRelated, getStories, getStory } from "@/data/content";
import type { EnglishStoryEntry } from "@/data/en/types";
import {
  buildEnglishStories,
  englishEpisodesFor,
  englishThemes,
  englishVehicles,
  nextEnglishStory,
  relatedEnglishStories,
} from "./en-stories";
import { englishSourceHash, sourceHashOf } from "./source-hash";

function entry(slug: string): EnglishStoryEntry {
  return {
    slug,
    title: `Title ${slug}`,
    blurb: `Blurb ${slug}`,
    about: "About",
    questions: ["Question one?", "Question two?"],
    forParents: "Parent note",
    scenes: { kind: "outline", lines: ["Scene"] },
    reviewedOn: "2026-12-22",
    sourceHash: "x",
  };
}

const stories = buildEnglishStories(getStories(), ["ep-4", "ep-42", "ep-6", "ep-999"].map(entry));

describe("buildEnglishStories", () => {
  it("只留中英都有的集數，由新到舊", () => {
    expect(stories.map((story) => story.slug)).toEqual(["ep-42", "ep-6", "ep-4"]);
    expect(buildEnglishStories(getStories(), [])).toEqual([]);
  });

  it("給畫面用的文字都是英文，只有車種留中文 key", () => {
    for (const { vehicle, ...rest } of stories) {
      expect(JSON.stringify(rest)).not.toMatch(/[\u3000-\u9fff]/);
      expect(vehicle).toBe(getStory(rest.slug)!.vehicle);
    }
    expect(stories[2]!.tags).toEqual(["Promises & Responsibility"]);
  });

  it("親子小活動與家長指引：英文沒寫就不帶，不退回中文", () => {
    const [ep5] = buildEnglishStories(getStories(), [entry("ep-5")]);
    expect(getStory("ep-5")!.familyActivity).toBeTruthy();
    expect(ep5!.familyActivity).toBeUndefined();
    expect(ep5!.parentGuide).toBeUndefined();
  });
});

describe("下一集、相關故事、篩選與角色集數都只有英文版的集數", () => {
  const slugs = new Set(stories.map((story) => story.slug));

  it("下一集跳過沒有英文的集數，最後一集沒有下一集", () => {
    expect(nextEnglishStory(stories, "ep-42")?.slug).toBe("ep-6");
    expect(nextEnglishStory(stories, "ep-4")).toBeUndefined();
    expect(nextEnglishStory(stories, "ep-7")).toBeUndefined();
  });

  it("相關故事沿用中文版的關聯順序", () => {
    const related = relatedEnglishStories(stories, getRelated("ep-4", getStories().length));
    expect(related.map((story) => story.slug).sort()).toEqual(["ep-42", "ep-6"]);
    expect(related.every((story) => slugs.has(story.slug))).toBe(true);
  });

  it("主題與車種只列有故事的", () => {
    expect(englishThemes(stories)).toEqual(["成長勇氣", "責任品格", "生活好習慣", "交友與合作助人"]);
    expect(englishVehicles(stories).sort()).toEqual(
      ["ep-4", "ep-6", "ep-42"].map((slug) => getStory(slug)!.vehicle).sort(),
    );
  });

  it("角色集數由小到大、標題不截字", () => {
    expect(englishEpisodesFor(stories, ["ep-42", "ep-4", "ep-7"])).toEqual([
      { slug: "ep-4", ep: 4, title: "Title ep-4" },
      { slug: "ep-42", ep: 42, title: "Title ep-42" },
    ]);
  });
});

describe("sourceHashOf", () => {
  const cues = [{ t: 0, text: "大家好" }, { t: 2, text: "我是馬米" }];

  it("標題或字幕文字改了就不同，只調時間不變", () => {
    const base = sourceHashOf("標題", cues);
    expect(sourceHashOf("新標題", cues)).not.toBe(base);
    expect(sourceHashOf("標題", [cues[0]!, { t: 2, text: "我是媽咪" }])).not.toBe(base);
    expect(sourceHashOf("標題", cues.map((cue) => ({ ...cue, t: cue.t + 1 })))).toBe(base);
  });

  it("用集數查得到指紋；集數不存在就丟錯", () => {
    expect(englishSourceHash("ep-4")).toMatch(/^[0-9a-f]{12}$/);
    expect(() => englishSourceHash("ep-999")).toThrow("ep-999");
  });
});
