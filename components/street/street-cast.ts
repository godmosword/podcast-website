/**
 * 「車車大街」原型的角色與故事對應（只給 /studio/street 用）。
 * `characterIds` 只補到 ep-30 左右，所以原型先手列；正式做時要補齊資料，不要再抄一份。
 * `slugs` 的順序＝推薦順序：主角的集數先、新的在前。
 */
export type StreetCharacter = {
  id: string;
  name: string;
  sticker: string;
  scene: "park" | "forest" | "town";
  slugs: readonly string[];
};

const STICKERS = "/games/v2/dino-sushi";

export const STREET_CAST: readonly StreetCharacter[] = [
  {
    id: "xiao-hong",
    name: "小紅賽車",
    sticker: `${STICKERS}/customers/xiaohong.webp`,
    scene: "park",
    slugs: ["ep-34", "ep-25", "ep-24", "ep-23", "ep-18", "ep-3"],
  },
  {
    id: "duo-duo",
    name: "恐龍車多多",
    sticker: `${STICKERS}/duoduo/sm/sticker-laugh.webp`,
    scene: "forest",
    slugs: ["ep-42", "ep-35", "ep-32", "ep-19", "ep-15", "ep-9"],
  },
  {
    id: "an-an",
    name: "安安救護車",
    // 遊戲那張的引擎蓋和車頂去背破洞，這份補過車身
    sticker: "/studio/street/anan.webp",
    scene: "town",
    slugs: ["ep-6", "ep-19", "ep-16"],
  },
];

/** 先給還沒聽過的；都聽過就回到推薦的第一集。 */
export function pickStory<T extends { slug: string }>(
  stories: readonly T[],
  completed: ReadonlySet<string>,
): T | undefined {
  return stories.find((story) => !completed.has(story.slug)) ?? stories[0];
}
