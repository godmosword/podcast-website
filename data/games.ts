type AgeBand = "explore" | "challenge";

export type GameType = "match" | "blocks" | "coloring" | "cooking" | "driving";

type GameArt = {
  cover: string;
  thumbnail?: string;
  position?: string;
  /** 玩法鈕角落。預設右下；主角佔住右下時改右上。 */
  fab?: "top-end";
  alt: string;
};

/** 首玩教學示範的手勢圖示種類：對應 TutorialOverlay 內建 inline SVG。 */
type TutorialGesture = "tap" | "swipe" | "hold" | "arrows";

/** 單步教學：一個手勢圖示 + 一句 ≤10 字說明。 */
export type TutorialStep = {
  text: string;
  gesture: TutorialGesture;
};

/** UX-P0-4：challenge 遊戲列表卡家長提示（僅文案，不隱藏入口）。 */
export const CHALLENGE_PARENT_TIP = "爸媽陪玩更有趣" as const;

export type GameMeta = {
  slug: string;
  title: string;
  desc: string;
  /** Hub 主打卡短情緒句（≤14 字）。 */
  /** 三字動作詞（兒童減法審：卡片上配玩法圖示顯示，不用長句） */
  teaser: string;
  href: string;
  emoji: string;
  accent: string;
  ageBand: AgeBand;
  ageRange: string;
  estMinutes: number;
  hasScore: boolean;
  hasTimer: boolean;
  gameType: GameType;
  controls: readonly string[];
  art: GameArt;
  /** 首玩教學示範 overlay 的步驟資料（2–3 步）。 */
  tutorial: readonly TutorialStep[];
};

export const GAMES: GameMeta[] = [
  {
    slug: "candy-match",
    title: "車車消消樂",
    desc: "小朋友的第一款消除遊戲：找一找、排一排、消一消，完成繽紛任務！",
    teaser: "找一樣",
    href: "/games/candy-match",
    emoji: "🍭",
    accent: "var(--c-pink)",
    ageBand: "explore",
    ageRange: "3–7 歲",
    estMinutes: 5,
    hasScore: false,
    hasTimer: false,
    gameType: "match",
    controls: ["點兩格交換", "拖曳也可以"],
    art: {
      cover: "/games/v2/candy-match/cover.webp",
      thumbnail: "/games/v2/candy-match/cover.webp",
      alt: "粉紅黏土遊樂園裡的車車消消樂方塊與車車",
    },
    tutorial: [
      { text: "點兩個相鄰的圖案", gesture: "tap" },
      { text: "三個一樣就消除", gesture: "tap" },
      { text: "髒髒的格子消掉就乾淨", gesture: "tap" },
    ],
  },
  {
    slug: "dino-sushi",
    title: "多多壽司屋",
    desc: "幫恐龍車多多開壽司店：選飯、放料，用輸送帶送給點餐的朋友吃！沒有倒數，做錯了也能補。",
    teaser: "做壽司",
    href: "/games/dino-sushi",
    emoji: "🍣",
    accent: "var(--c-mint)",
    ageBand: "explore",
    ageRange: "3–7 歲",
    estMinutes: 5,
    hasScore: false,
    hasTimer: false,
    gameType: "cooking",
    controls: ["點飯和料做壽司", "做好了送給朋友"],
    art: {
      cover: "/games/v2/dino-sushi/cover.webp",
      thumbnail: "/games/v2/dino-sushi/cover.webp",
      alt: "恐龍車多多在黏土迴轉壽司店前，張大嘴等著吃壽司",
    },
    tutorial: [
      { text: "先選一種飯", gesture: "tap" },
      { text: "點料放到飯上", gesture: "tap" },
      { text: "做好了，送給點餐的朋友", gesture: "tap" },
    ],
  },
  {
    slug: "coloring-book",
    title: "繪本塗塗鴉",
    desc: "選一臺車車或一個故事畫面，先用蠟筆塗塗看，再用填滿把整塊塗上顏色！",
    teaser: "塗一塗",
    href: "/games/coloring-book",
    emoji: "🖍️",
    accent: "var(--c-sky)",
    ageBand: "explore",
    ageRange: "3–7 歲",
    estMinutes: 8,
    hasScore: false,
    hasTimer: false,
    gameType: "coloring",
    controls: ["選顏色塗一塗", "點填滿，整塊上色"],
    art: {
      cover: "/games/v2/coloring-book/cover.webp",
      thumbnail: "/games/v2/coloring-book/cover.webp",
      position: "50% 48%",
      fab: "top-end",
      alt: "小紅賽車和恐龍車多多坐在翻開的著色本兩旁，書上放著一支蠟筆",
    },
    tutorial: [
      { text: "點顏色選一種", gesture: "tap" },
      { text: "點線稿塗上顏色", gesture: "tap" },
      { text: "點填滿，整塊上色", gesture: "tap" },
    ],
  },
  {
    slug: "orange-express",
    title: "小橘特快車",
    desc: "坐上小橘的駕駛台，推左邊讓車走、拉右邊讓車停，到站開門接朋友。",
    teaser: "開開車",
    href: "/games/orange-express",
    emoji: "🍊",
    accent: "color-mix(in srgb, var(--c-yellow) 62%, var(--c-pink))",
    ageBand: "explore",
    ageRange: "3–7 歲",
    estMinutes: 4,
    hasScore: false,
    hasTimer: false,
    gameType: "driving",
    controls: ["左邊推，車會走", "右邊拉，車會停", "門亮了就按"],
    art: {
      cover: "/games/v2/orange-express/cover.webp",
      thumbnail: "/games/v2/orange-express/cover.webp",
      alt: "小橘沿著山坡上的彎道開過來，左邊是月台，遠處有摩天輪",
    },
    tutorial: [
      { text: "左邊讓車走", gesture: "arrows" },
      { text: "右邊讓車停", gesture: "arrows" },
      { text: "門亮了再按", gesture: "tap" },
    ],
  },
];

/** 遊樂園動線：玩完 A 建議去 B。 */
/** 下一站動線：必須是走得完的單一環，否則有遊戲永遠不會被推薦到。 */
export const GAME_NEXT: Record<string, string> = {
  "candy-match": "dino-sushi",
  "dino-sushi": "coloring-book",
  "coloring-book": "orange-express",
  "orange-express": "candy-match",
};

/**
 * 依 slug 取遊戲；找不到就丟。
 *
 * 呼叫端（各遊戲頁的 JSON-LD）傳的是寫死的字面值，slug 打錯是編譯期就該炸的
 * 錯誤，不是要在 runtime 悄悄降級的狀況——回 null 只會讓結構化資料無聲消失。
 */
export function gameBySlug(slug: string): GameMeta {
  const game = GAMES.find((g) => g.slug === slug);
  if (!game) throw new Error(`未知的遊戲 slug：${slug}`);
  return game;
}

/** 依 slug 取下一站遊戲；找不到回 null。 */
export function getNextGame(slug: string): GameMeta | null {
  const next = GAME_NEXT[slug];
  if (!next) return null;
  return GAMES.find((game) => game.slug === next) ?? null;
}

/** challenge 遊戲回傳家長提示文案；explore 不回傳。 */
export function gameParentTip(game: GameMeta): string | null {
  return game.ageBand === "challenge" ? CHALLENGE_PARENT_TIP : null;
}
