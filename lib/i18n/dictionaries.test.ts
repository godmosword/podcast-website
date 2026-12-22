import { describe, expect, it } from "vitest";
import { STORY_FINDER_THEMES } from "@/data/episode-themes";
import { getCatalogStories } from "@/data/content";
import { chromeI18n } from "./chrome";
import { en } from "./en";
import { zh } from "./zh";

type Leaf = { path: string; value: string };

function leaves(node: unknown, path = ""): Leaf[] {
  if (typeof node === "string") return [{ path, value: node }];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, child]) =>
    leaves(child, path ? `${path}.${key}` : key),
  );
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("中英字典", () => {
  const zhLeaves = new Map(leaves(zh).map((leaf) => [leaf.path, leaf.value]));

  it("英文值沒有中文，品牌聲明引用的中文名稱除外", () => {
    const withChinese = leaves(en)
      .filter(({ value }) => /[\u3000-\u9fff\uff00-\uffef]/.test(value))
      .map(({ path }) => path);
    expect(withChinese).toEqual(["footer.brandNotice"]);
  });

  it("要代入的欄位中英一致；篩選器的英文名稱多帶目前選項", () => {
    const extra = new Set(["stories.vehicleSelect", "stories.themeSelect"]);
    for (const { path, value } of leaves(en)) {
      const zhValue = zhLeaves.get(path);
      if (zhValue === undefined || extra.has(path)) continue;
      expect(placeholders(value), path).toEqual(placeholders(zhValue));
    }
    expect(placeholders(en.stories.vehicleSelect)).toEqual(["{current}"]);
    expect(placeholders(en.stories.themeSelect)).toEqual(["{current}"]);
  });

  it("英文沒有空字串", () => {
    expect(leaves(en).filter(({ value }) => value.trim() === "")).toEqual([]);
  });

  it("每個主題都有英文名稱；缺英文的車種只列出，不擋中文新集", () => {
    expect(Object.keys(en.themes).sort()).toEqual([...STORY_FINDER_THEMES].sort());
    const missing = [...new Set(getCatalogStories().map((story) => story.vehicle))].filter(
      (vehicle) => !en.vehicles[vehicle],
    );
    if (missing.length > 0) console.warn(`還沒有英文名稱的車種：${missing.join("、")}`);
  });

  it("導覽列用的語系只換導覽與日夜切換", () => {
    expect(chromeI18n("zh").dict).toBe(zh);
    expect(chromeI18n("en").dict.nav).toEqual(en.nav);
    expect(chromeI18n("en").dict.theme).toEqual(en.theme);
  });
});
