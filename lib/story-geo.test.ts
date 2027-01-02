import { describe, expect, it, vi } from "vitest";
import { getStories, getStory, storiesByNewest } from "@/data/content";
import {
  familyActivityShowNote,
  firstSentence,
  storyDefinitionSummary,
  storyOutlineItems,
  storyOutlinePreviewItems,
  storyZoneMapShowNote,
} from "./story-geo";

describe("storyDefinitionSummary", () => {
  it("每集產生 80–120 字的 answer-first 摘要", () => {
    for (const story of getStories()) {
      const summary = storyDefinitionSummary(story);
      const length = Array.from(summary).length;

      expect(length, story.slug).toBeGreaterThanOrEqual(80);
      expect(length, story.slug).toBeLessThanOrEqual(120);
      expect(summary, story.slug).toContain(`第 ${story.ep} 集`);
      expect(summary, story.slug).toContain("適合");
    }
  });

  it("不把社群導流和網址帶進定義式摘要", () => {
    const summary = storyDefinitionSummary(storiesByNewest()[0]);

    expect(summary).not.toMatch(/https?:|IG|threads|FB|五星|留言|許願/);
  });
});

describe("firstSentence", () => {
  it("書名號、引號、括號裡的句號問號不算句尾", () => {
    expect(firstSentence("錄《收割機後面的小鳥在做什麼？》這一集的時候，Bonbon 唱起歌。後面還有。")).toBe(
      "錄《收割機後面的小鳥在做什麼？》這一集的時候，Bonbon 唱起歌",
    );
    expect(firstSentence("他說「好！」然後出發了。")).toBe("他說「好！」然後出發了");
    expect(firstSentence("（嘘。）安靜。")).toBe("（嘘。）安靜");
    expect(firstSentence("一般的句子。第二句")).toBe("一般的句子");
    expect(firstSentence("沒有句尾")).toBe("沒有句尾");
    // 括號沒閉合：退回遇到第一個句尾就斷
    expect(firstSentence("開頭《沒有收尾。第二句。")).toBe("開頭《沒有收尾");
  });

  it("全部集數的定義式摘要沒有被切在括號中間", () => {
    for (const story of getStories()) {
      const summary = storyDefinitionSummary(story);
      for (const [open, close] of [["《", "》"], ["「", "」"]] as const) {
        expect(summary.split(open).length, `${story.slug} ${open}${close}`).toBe(summary.split(close).length);
      }
    }
  });

  it("EP38 描述保留完整書名", () => {
    const ep38 = getStory("ep-38");
    if (!ep38) return;
    expect(storyDefinitionSummary(ep38)).toContain("《收割機後面的小鳥在做什麼？》");
  });
});

describe("storyOutlineItems", () => {
  it("每集都有 SSR 可見的大綱或字幕項目", () => {
    for (const story of getStories()) {
      const outline = storyOutlineItems(story);
      expect(outline.length, story.slug).toBeGreaterThanOrEqual(3);
      expect(outline.every((line) => line.trim().length > 0), story.slug).toBe(
        true,
      );
    }
  });
});

describe("storyOutlinePreviewItems", () => {
  it("預設只取前三點精簡大綱", () => {
    for (const story of getStories()) {
      const preview = storyOutlinePreviewItems(story);
      const full = storyOutlineItems(story);

      expect(preview.length, story.slug).toBeLessThanOrEqual(3);
      expect(preview, story.slug).toEqual(full.slice(0, preview.length));
    }
  });
});

describe("familyActivity 輸出 helpers", () => {
  it("有 familyActivity 的集數產生 show note", () => {
    const story = getStory("ep-5");
    expect(story?.familyActivity).toBeDefined();

    const note = familyActivityShowNote(story!);
    expect(note).toContain("🏡 聽完聊一聊：");
    expect(note).toContain(story!.familyActivity!.question);
    expect(note).toContain("延伸小活動：");
  });

  it("無 familyActivity 的集數回傳 null", () => {
    const story = getStories().find((s) => !s.familyActivity);
    expect(story).toBeDefined();
    expect(familyActivityShowNote(story!)).toBeNull();
  });

  it("有 zoneId 的集數產生地圖 show note", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");
    const story = getStory("ep-1");
    expect(story?.zoneId).toBe("car-park");
    expect(storyZoneMapShowNote(story!)).toBe(
      "📍 在樂園地圖上看：https://example.com/adventures/car-park",
    );
    vi.unstubAllEnvs();
  });

  it("無 zoneId 的集數 storyZoneMapShowNote 回傳 null", () => {
    // back catalog 已全數對映，改用合成無 zoneId 故事驗證降級路徑
    const base = getStories()[0]!;
    const story = { ...base, zoneId: undefined };
    expect(storyZoneMapShowNote(story)).toBeNull();
  });
});
