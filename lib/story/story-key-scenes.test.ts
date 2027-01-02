import { describe, expect, it } from "vitest";
import { getStory } from "@/data/content";
import { getSubtitles } from "@/lib/story/subtitles";
import {
  HIGHLIGHT_SCENE_NOTE,
  highlightScenesFromCues,
  storyDetailOutline,
} from "./story-key-scenes";

describe("highlightScenesFromCues", () => {
  it("接起碎句，並把過長的逐字稿收成少數重點", () => {
    const cues = [
      { t: 0, text: "小紅豆汽車和爸爸" },
      { t: 2, text: "來到汽車工廠參觀。" },
      { t: 8, text: "導覽機器人阿比" },
      { t: 10, text: "帶他們看設計圖。" },
      { t: 20, text: "有" },
      { t: 40, text: "組裝好的車身送到噴漆室，變成亮亮的紅色。" },
      { t: 70, text: "最後做安全檢查，車子才能開上路。" },
    ];
    const lines = highlightScenesFromCues(cues);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.some((line) => line.includes("汽車工廠"))).toBe(true);
    expect(lines.join("")).not.toMatch(/本集主題|適合年齡|親子延伸/);
    expect(lines.every((line) => line.length >= 16)).toBe(true);
  });

  it("空字幕沒有重點", () => {
    expect(highlightScenesFromCues([])).toEqual([]);
    expect(highlightScenesFromCues([{ t: 0, text: "   " }])).toEqual([]);
  });
});

describe("storyDetailOutline", () => {
  it("有場景字幕時只用字幕，不混入逐字稿", () => {
    const outline = storyDetailOutline({
      captions: [" 第一幕看工廠 ", ""],
      cues: [{ t: 0, text: "這句不該出現在大綱裡，因為已經有場景字幕。" }],
    });
    expect(outline).toEqual({ kind: "captions", lines: ["第一幕看工廠"] });
  });

  it("沒有場景字幕時用重點片段，不用模板大綱", () => {
    const outline = storyDetailOutline({
      captions: [],
      cues: [
        { t: 0, text: "圈圈和點點為了積木吵架。" },
        { t: 12, text: "森林失火了，兩兄弟決定一起滅火。" },
        { t: 30, text: "火熄了以後，他們把積木分好再玩。" },
      ],
    });
    expect(outline.kind).toBe("highlights");
    if (outline.kind !== "highlights") return;
    expect(outline.lines.join("")).toContain("一起滅火");
    expect(outline.lines.join("")).not.toContain("本集主題");
    expect(HIGHLIGHT_SCENE_NOTE).not.toMatch(/完整逐字稿|WebVTT/);
  });

  it("ep-41 沒有場景字幕，重點場景比摘要更長，而且不是整份逐字稿", () => {
    const story = getStory("ep-41");
    expect(story).toBeTruthy();
    expect(story?.captions?.length ?? 0).toBe(0);
    const cues = getSubtitles("ep-41");
    expect(cues && cues.length).toBeGreaterThan(20);
    const outline = storyDetailOutline({ captions: story?.captions, cues });
    expect(outline.kind).toBe("highlights");
    if (outline.kind !== "highlights") return;
    const text = outline.lines.join("");
    expect(outline.lines.length).toBeGreaterThanOrEqual(6);
    expect(outline.lines.length).toBeLessThanOrEqual(10);
    expect(text.length).toBeGreaterThan(200);
    expect(text.length).toBeLessThan((cues ?? []).map((cue) => cue.text).join("").length);
    expect(text).not.toMatch(/本集主題|適合年齡|親子延伸|完整逐字稿/);
  });
});
