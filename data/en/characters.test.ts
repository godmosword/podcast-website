import { describe, expect, it } from "vitest";
import { getCharacters } from "@/data/characters";
import { ENGLISH_CHARACTERS, englishCharacters, englishCharactersForStory } from "./characters";
import { ENGLISH_STORIES } from "./stories";

/** 有寫英文的角色要完整；中文新角色還沒寫英文時只列出，不擋中文上架。 */
describe("英文角色", () => {
  const catalog = new Map(getCharacters().map((character) => [character.id, character]));

  it("id 都是真的角色，欄位有內容、沒有中文，也不寫 he／she", () => {
    for (const [id, entry] of Object.entries(ENGLISH_CHARACTERS)) {
      expect(catalog.has(id), id).toBe(true);
      for (const text of Object.values(entry)) {
        expect(text.trim(), id).not.toBe("");
        expect(text, id).not.toMatch(/[\u3000-\u9fff]/);
        expect(text, id).not.toMatch(/\b(?:he|she|his|her|hers|him)\b/i);
      }
    }
    const missing = [...catalog.keys()].filter((id) => !(id in ENGLISH_CHARACTERS));
    if (missing.length > 0) console.info(`還沒有英文介紹的角色：${missing.join("、")}`);
  });

  it("中文名跟著中文圖鑑走，圖鑑順序也相同", () => {
    const listed = englishCharacters();
    expect(listed.map((character) => character.id)).toEqual(
      [...catalog.keys()].filter((id) => id in ENGLISH_CHARACTERS),
    );
    for (const { id, name, zhName } of listed) {
      expect(name, id).toBe(ENGLISH_CHARACTERS[id]!.name);
      if (zhName) expect(catalog.get(id)!.name, id).toContain(zhName);
    }
  });

  it("每一集英文故事都有角色可以列", () => {
    for (const { slug } of ENGLISH_STORIES) {
      expect(englishCharactersForStory(slug).length, slug).toBeGreaterThan(0);
    }
  });
});
