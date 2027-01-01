import { describe, expect, it } from "vitest";
import { getCharacters } from "@/data/characters";
import { ENGLISH_CHARACTERS, englishCharacters, englishCharactersForStory } from "./characters";
import { ENGLISH_STORIES } from "./stories";

/** 角色是人寫的，不是同步進來的：中文新增角色時，英文要在同一個 PR 補。 */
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
    expect(missing, "在 data/en/characters.ts 補英文介紹").toEqual([]);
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
