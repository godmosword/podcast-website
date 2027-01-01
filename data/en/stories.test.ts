import { describe, expect, it } from "vitest";
import { getCatalogStories } from "@/data/content";
import { englishStories, staleEnglishStories } from "./catalog";
import { ENGLISH_STORIES } from "./stories";

/**
 * 英文稿的檢查。有英文條目但不完整才失敗；整集還沒寫只列清單，不擋新集同步到實驗站。
 * 上官網要中英一起：缺英文由 release:approve 與 lib/official-release.test.ts 擋。
 */
describe("英文集數", () => {
  const catalog = new Set(getCatalogStories().map((story) => story.slug));

  it("slug 不重複，而且都是真的集數", () => {
    const slugs = ENGLISH_STORIES.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => !catalog.has(slug))).toEqual([]);
  });

  it("寫進來的條目欄位都有內容，畫面文字沒有中文", () => {
    for (const entry of ENGLISH_STORIES) {
      const { slug, sourceHash, reviewedOn, scenes, questions, ...text } = entry;
      expect(reviewedOn, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sourceHash, slug).toMatch(/^[0-9a-f]{12}$/);
      const lines = [text.title, text.blurb, text.about, text.forParents, ...questions, ...scenes.lines];
      expect(scenes.lines.length, slug).toBeGreaterThan(0);
      expect(lines.filter((line) => line.trim() === ""), slug).toEqual([]);
      expect(JSON.stringify({ ...text, questions, scenes }), slug).not.toMatch(/[\u3000-\u9fff]/);
    }
  });

  it("英文清單就是英文版的故事來源；還沒寫的與過期的只列出", () => {
    expect(englishStories().map((story) => story.slug).sort()).toEqual(
      ENGLISH_STORIES.map((entry) => entry.slug).sort(),
    );
    const written = new Set(ENGLISH_STORIES.map((entry) => entry.slug));
    const missing = [...catalog].filter((slug) => !written.has(slug));
    console.info(`還沒有英文版：${missing.length} 集`);
    const stale = staleEnglishStories();
    if (stale.length > 0) console.warn(`中文改過、英文要重看：${stale.join("、")}`);
  });
});
