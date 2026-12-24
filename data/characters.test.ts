import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import rawCharacters from "./characters.json";
import {
  HOST_CHARACTER_IDS,
  getCharacterName,
  getCharacters,
  getCharactersForStory,
} from "./characters";

type SceneFile = {
  slug: string;
  scenes: { characters?: string[] }[];
};

function readSceneFiles(): SceneFile[] {
  const dir = join(import.meta.dirname, "scenes");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as SceneFile);
}

/** 場景插畫裡畫到的名字（含別名）→ 名冊正式名稱。 */
function canonicalNameByAlias(): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of rawCharacters as { name: string; aliases?: string[] }[]) {
    for (const alias of [entry.name, ...(entry.aliases ?? [])]) {
      map.set(alias, entry.name);
    }
  }
  return map;
}

describe("getCharacters", () => {
  it("回傳完整角色清單給角色頁與 JSON-LD 使用", () => {
    const characters = getCharacters();
    expect(characters.length).toBeGreaterThanOrEqual(20);
    expect(characters.map((c) => c.id)).toContain("an-an");
    expect(characters.every((c) => c.name && c.vehicle && c.personality)).toBe(
      true,
    );
  });
});

describe("getCharactersForStory", () => {
  it("maps ep-6 to an-an", () => {
    const ids = getCharactersForStory("ep-6").map((c) => c.id);
    expect(ids).toContain("an-an");
  });

  it("舊 slug ambulance 仍可對應角色", () => {
    const ids = getCharactersForStory("ambulance").map((c) => c.id);
    expect(ids).toContain("an-an");
  });

  it("ep-9 含多多與鈴鈴", () => {
    const ids = getCharactersForStory("ep-9").map((c) => c.id);
    expect(ids).toContain("duo-duo");
    expect(ids).toContain("ling-ling");
  });

  it("ep-1 含沃特與 Bonbon", () => {
    const ids = getCharactersForStory("ep-1").map((c) => c.id);
    expect(ids).toContain("watt");
    expect(ids).toContain("bong-bong");
  });

  it("主持人排在該集角色最後，故事 OG 圖的前 3 位留給主角", () => {
    const hosts = new Set(HOST_CHARACTER_IDS);
    for (let ep = 1; ep <= 40; ep += 1) {
      const ids = getCharactersForStory(`ep-${ep}`).map((c) => c.id);
      const firstHost = ids.findIndex((id) => hosts.has(id));
      if (firstHost < 0) continue;
      expect(
        ids.slice(firstHost).every((id) => hosts.has(id)),
        `ep-${ep}：${ids.join("、")}`,
      ).toBe(true);
    }
    expect(getCharactersForStory("ep-13").slice(0, 3).map((c) => c.id)).toContain(
      "a-ku",
    );
  });

  it("ep-2 含小飛", () => {
    const ids = getCharactersForStory("ep-2").map((c) => c.id);
    expect(ids).toContain("xiao-fei");
  });

  it("ep-3 含小紅、藍色小巴士、黃色計程車", () => {
    const ids = getCharactersForStory("ep-3").map((c) => c.id);
    expect(ids).toContain("xiao-hong");
    expect(ids).toContain("lan-ba-shi");
    expect(ids).toContain("huang-ji-cheng");
  });

  it("ep-15 含多多、噴噴、玲玲、咚咚、小紅、髒髒小怪獸", () => {
    const ids = getCharactersForStory("ep-15").map((c) => c.id);
    expect(ids).toContain("duo-duo");
    expect(ids).toContain("pen-pen");
    expect(ids).toContain("ling-ling");
    expect(ids).toContain("dong-dong");
    expect(ids).toContain("xiao-hong");
    expect(ids).toContain("dirty-germs");
  });

  it("ep-16 含噗噗豬、海龜老師暖暖、安安、小紅", () => {
    const ids = getCharactersForStory("ep-16").map((c) => c.id);
    expect(ids).toContain("pu-pu-pig");
    expect(ids).toContain("nuan-nuan-turtle");
    expect(ids).toContain("an-an");
    expect(ids).toContain("xiao-hong");
  });

  it("ep-20 含水泥車阿尼", () => {
    const ids = getCharactersForStory("ep-20").map((c) => c.id);
    expect(ids).toContain("a-ni");
  });

  it("ep-18 含水上樂園主角：小紅、噗噗豬、暖暖", () => {
    const ids = getCharactersForStory("ep-18").map((c) => c.id);
    expect(ids).toContain("xiao-hong");
    expect(ids).toContain("pu-pu-pig");
    expect(ids).toContain("nuan-nuan-turtle");
  });

  it("ep-19 含多多、爆米花老爺爺、安安", () => {
    const ids = getCharactersForStory("ep-19").map((c) => c.id);
    expect(ids).toContain("duo-duo");
    expect(ids).toContain("popcorn-truck");
    expect(ids).toContain("an-an");
  });

  it("ep-21 含自動駕駛計程車知知（非黃色計程車）", () => {
    const ids = getCharactersForStory("ep-21").map((c) => c.id);
    expect(ids).toContain("zhi-zhi");
    expect(ids).not.toContain("huang-ji-cheng");
  });

  it("ep-23 含小紅賽車的爸爸與小紅賽車", () => {
    const ids = getCharactersForStory("ep-23").map((c) => c.id);
    expect(ids).toContain("xiao-hong-dad");
    expect(ids).toContain("xiao-hong");
  });

  it("ep-29 含大黃", () => {
    const ids = getCharactersForStory("ep-29").map((c) => c.id);
    expect(ids).toContain("da-huang");
  });

  it("ep-24 含小紅賽車的爸爸與小紅賽車", () => {
    const ids = getCharactersForStory("ep-24").map((c) => c.id);
    expect(ids).toContain("xiao-hong-dad");
    expect(ids).toContain("xiao-hong");
    expect(ids).toContain("xiao-hong-baby");
    expect(ids).not.toContain("xiao-hong-dad-young");
  });
});

describe("出場集數與場景插畫一致", () => {
  it("角色被畫進哪一集的場景，出場集數就要有那一集（圖鑑、故事頁角色條、已認識都靠它）", () => {
    const byAlias = canonicalNameByAlias();
    const nameById = new Map(
      getCharacters().map((character) => [character.id, getCharacterName(character.id)]),
    );
    const appearsInByName = new Map(
      getCharacters().map((character) => [
        nameById.get(character.id),
        new Set(character.appearsIn),
      ]),
    );

    const missing: string[] = [];
    for (const file of readSceneFiles()) {
      const drawn = new Set(
        file.scenes.flatMap((scene) => scene.characters ?? []).map((n) => byAlias.get(n) ?? n),
      );
      for (const name of drawn) {
        if (!appearsInByName.get(name)?.has(file.slug)) {
          missing.push(`${name} 缺 ${file.slug}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("getCharacterName", () => {
  it("回傳角色正式名稱供 roamer 打招呼使用", () => {
    expect(getCharacterName("xiao-hong")).toBe("小紅賽車");
    expect(getCharacterName("a-ku")).toBe("阿酷鑽地車");
    expect(getCharacterName("a-ni")).toBe("水泥車阿尼");
    expect(getCharacterName("zhi-zhi")).toBe("自動駕駛計程車知知");
    expect(getCharacterName("dudu")).toBe("小紅豆金龜車");
    expect(getCharacters().find((c) => c.id === "dudu")?.name).toBe("小紅豆汽車");
    expect(getCharacters().find((c) => c.id === "dudu")?.vehicle).toBe("金龜車");
    expect(getCharacterName("xiao-hong-dad")).toBe("紅爸");
    expect(getCharacters().find((c) => c.id === "xiao-hong-dad")?.name).toBe("紅爸");
    expect(getCharacterName("xiao-hong-baby")).toBe("小紅賽車年幼版");
    expect(getCharacterName("xiao-hong-dad-young")).toBeNull();
    expect(getCharacterName("diao-che")).toBe("吊車阿公");
    expect(getCharacters().find((c) => c.id === "diao-che")?.name).toBe("吊車阿公");
    expect(getCharacterName("da-huang")).toBe("大黃");
    expect(getCharacters().find((c) => c.id === "da-huang")?.name).toBe("大黃");
    expect(getCharacterName("monster-truck")).toBe("猛猛");
    expect(getCharacters().find((c) => c.id === "monster-truck")?.name).toBe("猛猛");
    expect(getCharacters().find((c) => c.id === "monster-truck")?.vehicle).toBe(
      "怪獸卡車",
    );
    expect(getCharacters().find((c) => c.id === "bong-bong")?.name).toBe("Bonbon");
    expect(getCharacters().find((c) => c.id === "bong-bong")?.vehicle).toBe("小男孩");
    expect(getCharacters().find((c) => c.id === "bong-bong")?.personality).toBe(
      "活潑充滿好奇心",
    );
    expect(getCharacters().find((c) => c.id === "mami")?.name).toBe("馬米");
    expect(getCharacters().find((c) => c.id === "mami")?.vehicle).toBe("主講者");
    expect(getCharacters().find((c) => c.id === "mami")?.personality).toBe(
      "溫暖引導與小朋友聊天",
    );
  });

  it("圖鑑卡片使用指定短名與描述", () => {
    const byId = new Map(getCharacters().map((character) => [character.id, character]));
    expect(byId.get("lan-ba-shi")).toMatchObject({
      name: "小藍",
      vehicle: "巴士",
      personality: "溫柔安慰、鼓勵朋友完成比賽",
    });
    expect(byId.get("huang-ji-cheng")).toMatchObject({
      name: "阿樂",
      vehicle: "計程車",
      personality: "開朗努力、贏了也會感謝對手",
    });
    expect(byId.get("popcorn-truck")).toMatchObject({
      name: "爆米花老爺爺",
      vehicle: "餐車",
    });
    expect(byId.get("pu-pu-pig")).toMatchObject({
      name: "噗噗豬",
      vehicle: "遊園車",
    });
    expect(byId.get("san-lun-che")).toMatchObject({
      name: "三輪車小捷",
      vehicle: "三輪車",
    });
    expect(getCharacterName("san-lun-che")).toBe("三輪車小捷");
    expect(byId.get("nuan-nuan-turtle")).toMatchObject({
      name: "暖暖老師",
      vehicle: "海龜",
      personality: "擅長游泳、很有耐心的教小朋友",
    });
  });

  it("查無角色時回傳 null", () => {
    expect(getCharacterName("not-real")).toBeNull();
  });
});
