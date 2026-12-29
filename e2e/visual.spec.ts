import { test, expect, type Locator, type Page } from "@playwright/test";
import {
  stabilizeVisualPage,
  type VisualTheme,
  type VisualViewportId,
} from "./visual-helpers";
import { dismissCandyIntro } from "./candy-helpers";
import { INTRO_PORTAL_ENABLED, skipIntroOverlay } from "./intro-gate";
import { PROGRESS_STORAGE_KEY } from "../lib/progress-store";
import { DUDU_EMOTION_BY_SEGMENT, DUDU_EMOTION_LABEL } from "../data/dudu-emotions";
import { pinClassicSushiDay } from "./helpers/dino-sushi";
import {
  jumpOrangeExpress,
  pinOrangeExpressDisplay,
  seedOrangeExpressJournal,
  startOrangeExpress,
} from "./helpers/orange-express";
import type { OrangeExpressHook } from "../lib/games/orange-express/types";

/**
 * D2 視覺回歸：Phase A smoke（5 頁 × 1280 light）+ Phase B 完整組合。
 * 主頁 × 390/1280 × light/night。
 */
test.describe.configure({ mode: "serial" });

// ADR-0004：首次進 `/` 會被 3D 開場覆蓋層蓋住。這支規格測的是 Landing 本身，
// 所以先表明這個分頁看過開場了，否則量到的是覆蓋層。
test.beforeEach(async ({ page }) => {
  await skipIntroOverlay(page);
});


/**
 * 視覺回歸是**本機 pre-push 工具**，刻意不進 CI——baseline 是 `-chromium-darwin`，
 * CI 跑 ubuntu，兩者像素不可能相符；維護雙平台 baseline 的成本高於它的價值。
 * `VISUAL_BASELINE_TRUSTED` gate 就是這個「只在本機跑」的執行機制，**不要拿掉**。
 *
 * 跑法：`npm run test:visual:trusted`；重產：再加 `-- --update-snapshots`，
 * 並**逐張人工目檢**後才提交。
 *
 * ── VIS-DEBT-1 結案（2026-08-24）──
 * 舊註解寫「baseline 與本機渲染環境脫節（OS／字型／Chromium）」是**誤判**。
 * 實測：snapshot 全為 `-chromium-darwin`（與本機同平台）、首頁 390 light 的 diff ratio
 * 只有 0.05（門檻 0.02），diff 圖顯示差異是「EP 18 vs EP 26」——baseline 停在 2026-07 的集數。
 *
 * 真正的根因是本檔自己：`fullPage: true` 且完全沒有 `mask`，把「隨每次上新集就改寫」
 * 的內容一起拍進 baseline，於是每出一集就失效，最後被放棄維護。
 * 下方的 `GROWING_PAGE_IDS` 與 `volatileMasks` 就是修這件事——**新增頁面時請一併評估
 * 該頁有沒有隨集數／資料變動的區域**，否則這個債會原地重生。
 */
const VISUAL_SKIP_REASON =
  "視覺回歸是本機 pre-push 工具（baseline 為 darwin，刻意不進 CI）。跑法：npm run test:visual:trusted；重產再加 -- --update-snapshots 並逐張目檢。";

test.beforeEach(() => {
  test.skip(process.env.VISUAL_BASELINE_TRUSTED !== "1", VISUAL_SKIP_REASON);
  // 基準是用凍結資料錄的（VIS-DEBT-2，見 lib/visual-fixture.ts）；拿活資料比只會整片紅，
  // 拿活資料重錄更糟——下個月又全部失效。一律走 npm run test:visual:trusted。
  if (process.env.VISUAL_FIXTURE !== "1") {
    throw new Error("視覺回歸要用凍結資料：請跑 npm run test:visual:trusted（會帶 VISUAL_FIXTURE=1）。");
  }
});

const VISUAL_PAGES = [
  { id: "home", name: "首頁", path: "/" },
  { id: "stories", name: "全部故事", path: "/stories" },
  { id: "games", name: "遊樂園", path: "/games" },
  { id: "story-ep-3", name: "單集 ep-3", path: "/story/ep-3" },
  { id: "adventures", name: "宇宙地圖", path: "/adventures" },
  { id: "characters", name: "角色圖鑑", path: "/characters" },
  { id: "about", name: "關於", path: "/about" },
  { id: "subscribe", name: "訂閱", path: "/subscribe" },
  { id: "feedback", name: "留言", path: "/feedback" },
  // T0.2：play-map 是 --cta-warm token 的消費者、D3 語彙來源、D5 拆檔對象，
  // 卻一直不在視覺回歸內——那是動它之前最需要的安全網。
  {
    id: "play-map",
    name: "親子遊樂地圖",
    path: "/for-parents/play-map",
  },
  {
    id: "place",
    name: "景點詳情",
    path: "/for-parents/play-map/ty-kids-museum",
  },
] as const;

type VisualPageId = (typeof VISUAL_PAGES)[number]["id"];

const VIEWPORTS: Record<
  VisualViewportId,
  { width: number; height: number; label: string }
> = {
  mobile: { width: 390, height: 844, label: "390" },
  desktop: { width: 1280, height: 720, label: "1280" },
};

/** 頂欄 980 斷點（已無 desktopNav）：頂欄 clip 回歸（漢堡／膠囊交界）。 */
const NAV_BREAKPOINT_VIEWPORTS = [
  { width: 979, height: 720, label: "979" },
  { width: 980, height: 720, label: "980" },
  { width: 1024, height: 720, label: "1024" },
] as const;

const THEMES: VisualTheme[] = ["light", "night"];
const LANDING_SEGMENTS = [
  { id: "stories", anchorId: "segment-stories" },
  { id: "health", anchorId: "segment-health" },
  { id: "picture-books", anchorId: "segment-picture-books" },
] as const;

/**
 * Phase A：保留 5 條黃金路徑 smoke（向後相容檔名）。
 * 新增的 play-map／place 不列入，一律走 `${id}-${viewport}-${theme}.png`。
 */
const SMOKE_PAGE_IDS = new Set<VisualPageId>([
  "home",
  "stories",
  "games",
  "adventures",
]);

/**
 * 只拍 viewport、不拍整頁的頁面。
 * stories、about 以前也在這裡（每出一集就長高）；改用凍結資料（VIS-DEBT-2）後頁高固定，回到整頁。
 */
const GROWING_PAGE_IDS = new Set<VisualPageId>([
  // play-map 4448px／place 2387px 的 fullPage 有兩個問題：
  // (a) maxDiffPixelRatio 0.02 在 1280×4448 上等於容許 11.4 萬像素不同，
  //     抓不到任何一種規範回歸——頁面越高，測試越測不到東西；
  // (b) 390×5827 的圖在任何 review 介面都會被縮到百來 px 寬，
  //     檔頭要求的「逐張人工目檢」實際上做不到。
  // 真正的覆蓋改由下方 COMPONENT_SHOTS 承擔。
  "play-map",
  "place",
]);

/**
 * ── MASK_DOCTRINE：什麼該遮、什麼不該遮 ──
 *
 * 1. **內容變更該紅**（新增一集、某角色多一個登場集數、景點資料異動）——
 *    那是該被人看到並確認的，讓它紅、目檢後重產。
 * 2. **樣式回歸該紅**——這是視覺測試存在的理由，絕不能被 mask 蓋掉。
 * 3. **只有純噪音才遮**：該區域變動**不會**連帶改變版面尺寸或其他未遮區域，
 *    遮掉它才真的買得到穩定性。
 *
 * 判準 3 是關鍵：Playwright 的 mask 只是在 bounding box 上塗色塊，
 * **不改變 layout**。所以只要該變動會讓元素長高、或同頁還有其他沒遮的同源數字，
 * mask 就擋不住失敗，只是白白盲掉一塊視覺。characters 的 62 顆 EP chip 與
 * play-map 的結果數都是這樣被撤回的。
 *
 * 易變區域的選擇器。
 *
 * **紅線：不得使用 CSS Modules 的 class 名**（例如 `LandingSegment-module__iN6yHW__playCta`）——
 * 那是 build hash，改一行 CSS 就變，mask 會靜默失效而沒有人發現。
 * 一律用 role／可見文字／語意標籤。
 *
 * 錨定 `^…$` 是為了避免整張卡片被吞進 mask：`getByRole("link", { name: /EP/ })`
 * 會命中整張故事卡，把封面與標題一起塗掉，那就等於關掉這頁的視覺測試。
 */
function volatileMasks(page: Page, pageId: VisualPageId): Locator[] {
  switch (pageId) {
    case "home":
      return [];
    case "stories":
      // 凍結資料（VIS-DEBT-2）：最新一集固定是 fixture 裡的 ep-22，「NEW · EP」與集數不再隨上新集變，不必遮。
      return [];
    case "characters":
      // **刻意不遮**。曾試遮 62 個角色卡的登場集數連結，實測後撤回：
      // 角色多一顆 EP chip 會讓該卡長高、整個格線往下位移，mask 只遮文字擋不住
      // 尺寸變化——付出 62 個元素的覆蓋率，卻擋不住它想擋的失敗模式。
      // 而且「某角色新增登場集數」本來就是該被看見的內容變更，讓它紅、人工確認後重產，
      // 比永久盲掉 62 顆 chip 的樣式回歸好。
      return [];
    case "play-map":
      // **刻意不遮**，理由與 characters 同一條判準（見檔頭 MASK_DOCTRINE）。
      // 曾遮「共 N 處」註腳與「N 個地方」結果數，複審後撤回：
      // (a) 買不到穩定性——同一張圖上位置選擇器 15 個縣市的命中數、名單分組標題、
      //     「已看 24／99」全都沒遮，任何會動到結果數的資料變更必然同時動到它們；
      // (b) 代價卻是塗掉 DESIGN.md 指名的東西——結果列的「N 個地方」與
      //     資料誠實紅線的頁首收錄摘要。
      return [];
    case "games":
    case "story-ep-3":
    case "adventures":
    case "about":
    case "subscribe":
    case "feedback":
    case "place":
      // 有易變內容（「資料於 2026 年 8 月核對」、附近景點的距離與排序），
      // 但同樣依 MASK_DOCTRINE 不遮：那些是該被看見的內容變更。
      return [];
    default:
      // 新增頁面卻忘了決定 mask 時，這裡會立刻炸。
      // 沒有這行的話 switch 會 fall through 回傳 undefined，
      // 截圖等同沒有 mask 而測試照樣綠——正是這次要修掉的靜默退化。
      return assertNever(pageId);
  }
}

function assertNever(value: never): never {
  throw new Error(
    `visual.spec：新增頁面 "${String(value)}" 未在 volatileMasks 決定 mask。` +
      `請明確回傳 []（該頁無易變區域）或列出要遮的 locator。`,
  );
}

/**
 * mask 靜默失效的防呆。
 *
 * 文案改寫或 role 變更都會讓 locator 命中 0 個元素，而 Playwright **不會報錯**——
 * 截圖只是少遮一塊，測試照樣綠，於是這頁悄悄退回「沒有 mask」的狀態，
 * 下次上新集才會以 baseline 失效的形式爆出來。這裡先斷言每個 mask 都真的抓到東西。
 */
const MAX_MASK_AREA_RATIO = 0.06;

async function assertMasksResolve(
  masks: Locator[],
  pageId: string,
): Promise<void> {
  for (const [index, mask] of masks.entries()) {
    const label = `${pageId} 的第 ${index + 1} 個 mask`;
    const count = await mask.count();

    // 下界：文案改寫或 role 變更會讓 locator 命中 0 個，而 Playwright 不報錯。
    expect(
      count,
      `visual.spec：${label} 命中 0 個元素，代表選擇器已失效（文案改寫或 role 變更）。` +
        `請更新它，不要讓測試靜默退回無 mask 狀態。`,
    ).toBeGreaterThan(0);

    // 上界：DOM 結構調整（例如文字外多包一層）會讓 mask 悄悄擴張成吞掉整張卡，
    // 而測試依然全綠。這是比 0 命中更危險的失效方向，因為它安靜且永久。
    const viewport = mask.page().viewportSize();
    if (!viewport) continue;
    const viewportArea = viewport.width * viewport.height;
    for (let i = 0; i < count; i += 1) {
      const box = await mask.nth(i).boundingBox();
      if (!box) continue;
      const ratio = (box.width * box.height) / viewportArea;
      expect(
        ratio,
        `visual.spec：${label} 的第 ${i + 1} 個元素佔了 viewport 的 ` +
          `${(ratio * 100).toFixed(1)}%（上限 ${MAX_MASK_AREA_RATIO * 100}%）。` +
          `mask 可能已擴張成吞掉整個區塊——那會讓這頁的視覺測試永遠是綠的。`,
      ).toBeLessThanOrEqual(MAX_MASK_AREA_RATIO);
    }
  }
}

/**
 * 元件級 baseline。
 *
 * 頁面級截圖改拍 viewport 後，摺線以下的 IA 會掉出取樣範圍；補回來的方式**不是**退回
 * fullPage（那會同時帶回「隨資料長高」與「容差被稀釋」兩個問題），而是針對
 * 高度不隨資料變動的元件個別取樣。
 *
 * 原則：**用「錨定在不會變的資料上」取代「遮掉會變的資料」**。
 * 錨定最早一集／固定景點 slug 比 mask 最新一集穩，而且不犧牲任何視覺屬性。
 */
const COMPONENT_SHOTS: {
  id: string;
  name: string;
  path: string;
  locator: (page: Page) => Locator;
  masks?: (page: Page) => Locator[];
  /** 進頁前寫好的本機狀態（addInitScript）；在第一次 goto 之前執行。 */
  seed?: (page: Page) => Promise<void>;
  /** 截圖前的操作（例如打開面板）；在 stabilizeVisualPage 之後執行。 */
  prepare?: (page: Page) => Promise<void>;
  /** 預設 1280×900。**改動只在某個斷點內生效的元件必須指定**——否則拍到的是
   *  另一套 CSS 分支，快照看似增加覆蓋、實際完全驗不到那個改動。 */
  viewport?: { width: number; height: number };
}[] = [
  {
    id: "stories-filter",
    name: "找故事篩選列",
    path: "/stories",
    // 走 aria-label + :has(標題)，不用 CSS Modules hash。
    locator: (page) =>
      page
        .locator('section[aria-label="找故事"] > div')
        .filter({ has: page.getByRole("heading", { name: "找故事" }) }),
    // 「N 則故事」以前要遮；凍結資料下固定是 6 則，不遮。
  },
  {
    id: "stories-card",
    name: "故事卡（錨定最早一集）",
    path: "/stories",
    // ep-1 的內容永遠不會再變 → 零 mask，StoryCard 的所有視覺屬性都測得到，
    // 包含 .marker pill 與 StoryProgressBadge（先寫一筆 ep-1 聽完，卡上才有星章）。
    seed: (page) => seedCompletedStories(page, ["ep-1"]),
    prepare: async (page) => {
      await expect(
        page.locator('a[href="/story/ep-1"]').first().getByRole("img", { name: "已聽完" }),
      ).toBeVisible();
    },
    locator: (page) => page.locator('a[href="/story/ep-1"]').first(),
  },
  {
    id: "play-map-scenarios",
    name: "今天想怎麼玩？情境卡",
    path: "/for-parents/play-map",
    // 四張程式畫的黏土插畫＋卡框底影語彙；卡上筆數不遮（MASK_DOCTRINE 判準 1）。
    locator: (page) => page.getByRole("group", { name: "今天想怎麼玩" }),
  },
  {
    id: "play-map-location-sheet",
    name: "選縣市面板（手機底部 sheet）",
    path: "/for-parents/play-map",
    viewport: { width: 390, height: 844 },
    // DESIGN.md 對位置選擇的規範密度最高（北中南分組、0 筆虛線、未收錄聲明、觸控尺寸）。
    prepare: async (page) => {
      await page.getByRole("button", { name: /^選擇地點，目前：/ }).click();
    },
    locator: (page) => page.getByRole("dialog", { name: "去哪裡玩？" }),
  },
  {
    id: "play-map-location-panel-desktop",
    name: "選縣市面板（桌機，從頁首打開）",
    path: "/for-parents/play-map",
    viewport: { width: 1440, height: 900 },
    // 從頁首打開時先把位置列捲到導覽列下方，面板整個放得下。以前面板接在頁面中段的觸發鈕下方，
    // 只剩約 380px，南部縣市與「尚未收錄」被切掉（元素截圖會只拍到被切的那一截）。
    prepare: async (page) => {
      await page.getByRole("button", { name: /^選擇地點，目前：/ }).click();
    },
    locator: (page) => page.getByRole("dialog", { name: "去哪裡玩？" }),
  },
  {
    id: "play-map-card",
    name: "景點卡（錨定固定 slug）",
    path: "/for-parents/play-map",
    locator: (page) => page.locator("li#ty-kids-museum"),
  },
  {
    id: "place-nearby",
    name: "景點詳情：附近還能去哪裡（地圖卡語彙）",
    path: "/for-parents/play-map/ty-kids-museum",
    viewport: { width: 390, height: 844 },
    // 凍結資料下附近景點固定是同一批（桃園三個 fixture 景點），類型圓章與卡框都在這張裡。
    locator: (page) => page.locator('section[aria-labelledby="nearby-heading"]'),
  },
  {
    id: "site-nav-drawer",
    name: "全站選單抽屜（開啟，390）",
    path: "/stories",
    viewport: { width: 390, height: 844 },
    prepare: async (page) => {
      await page.getByRole("button", { name: "選單", exact: true }).click();
    },
    locator: (page) => page.getByRole("navigation", { name: "網站選單" }),
  },
  {
    id: "landing-cta-row",
    name: "Landing 首段 CTA 文字塊",
    path: "/",
    viewport: { width: 390, height: 844 },
    // 錨在第一段（`data/landing-segments.ts` 的 stories），文案固定不隨集數變動
    locator: (page: Page) =>
      page.locator("#segment-stories [class*='ctaRow']"),
  },
];

test.setTimeout(120_000);

for (const pageDef of VISUAL_PAGES) {
  for (const viewportId of Object.keys(VIEWPORTS) as VisualViewportId[]) {
    for (const theme of THEMES) {
      const viewport = VIEWPORTS[viewportId];
      const isPhaseASmoke =
        viewportId === "desktop" &&
        theme === "light" &&
        SMOKE_PAGE_IDS.has(pageDef.id);

      const snapshotName = isPhaseASmoke
        ? `${pageDef.id}.png`
        : `${pageDef.id}-${viewport.label}-${theme}.png`;

      test(`visual：${pageDef.name} ${viewport.label} ${theme}`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto(pageDef.path);
        await stabilizeVisualPage(page, { theme });
        if (pageDef.id === "feedback") {
          // 表單在初始 HTML；牆可能是空標題或已核准列表，等殼穩定再截。
          await expect(
            page.getByRole("heading", { name: "留言給馬米跟Bonbon", level: 1 }),
          ).toBeVisible();
          await expect(
            page.getByRole("heading", { name: "大家的留言", level: 2 }),
          ).toBeVisible();
        }
        const masks = volatileMasks(page, pageDef.id);
        await assertMasksResolve(masks, pageDef.id);
        await expect(page).toHaveScreenshot(snapshotName, {
          fullPage: !GROWING_PAGE_IDS.has(pageDef.id),
          maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
          animations: "disabled",
          mask: masks,
        });
      });
    }
  }
}

/** 標題頁只截卡片：抬頭的遊戲名稱另有改動，不讓它牽動這張基準。 */
for (const [width, height, theme] of [
  [390, 844, "light"],
  [1280, 800, "night"],
] as const) {
  test(`visual：消消樂標題 ${width} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/games/candy-match");
    await stabilizeVisualPage(page, { theme });
    await expect(page.getByRole("list", { name: "玩法三步驟" })).toBeVisible();
    await expect(page.locator('[data-screen="title"]')).toHaveScreenshot(
      `candy-title-${width}-${theme}.png`,
      { maxDiffPixelRatio: 0.02, animations: "disabled" },
    );
  });
}

test("visual：消消樂地圖 390 light", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/games/candy-match");
  await stabilizeVisualPage(page, { theme: "light" });
  await page.getByRole("button", { name: /開始冒險/ }).click();
  await expect(page.getByTestId("candy-match-map")).toBeVisible();
  await expect(page).toHaveScreenshot("candy-map-390-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

/** 固定棋盤 seed（只有測試會設），可預設已通關站數以直接進後期大棋盤。 */
/** 先記下哪些集已聽完（與既有存檔合併，不蓋掉 pinTheme 寫的偏好）。 */
async function seedCompletedStories(page: Page, slugs: readonly string[]) {
  await page.addInitScript(
    ({ storageKey, completed }: { storageKey: string; completed: string[] }) => {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.engagement = { ...(parsed.engagement ?? {}), storiesCompleted: completed };
      localStorage.setItem(storageKey, JSON.stringify(parsed));
    },
    { storageKey: PROGRESS_STORAGE_KEY, completed: [...slugs] },
  );
}

async function seedCandy(page: Page, clearedLevels = 0) {
  await page.addInitScript(
    ({ storageKey, cleared }: { storageKey: string; cleared: number }) => {
      (window as unknown as { __candyMatchSeed: number }).__candyMatchSeed = 11;
      if (cleared <= 0) return;
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.gameProfile = {
        version: 5,
        ...(parsed.gameProfile ?? {}),
        medals: { "candy-match": Array(cleared).fill(1) },
      };
      localStorage.setItem(storageKey, JSON.stringify(parsed));
    },
    { storageKey: PROGRESS_STORAGE_KEY, cleared: clearedLevels },
  );
}

async function openCandyLevel(page: Page) {
  await page.getByRole("button", { name: /開始冒險/ }).click();
  await page.locator('button[data-next="true"]').click();
  await expect(page.getByTestId("candy-match-board")).toBeVisible();
  await dismissCandyIntro(page);
}

test("visual：消消樂第 1 關 390 light（固定棋盤）", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await seedCandy(page);
  await page.goto("/games/candy-match");
  await stabilizeVisualPage(page, { theme: "light" });
  await openCandyLevel(page);
  await expect(page).toHaveScreenshot("candy-level1-390-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

test("visual：消消樂第 8 站禮物 6×8 390 light（固定棋盤）", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await seedCandy(page, 7);
  await page.goto("/games/candy-match");
  await stabilizeVisualPage(page, { theme: "light" });
  await openCandyLevel(page);
  await expect(page).toHaveScreenshot("candy-level8-390-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

test("visual：消消樂第 6 站 1280 寬螢幕側欄（固定棋盤）", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await seedCandy(page, 5);
  await page.goto("/games/candy-match");
  await stabilizeVisualPage(page, { theme: "light" });
  await openCandyLevel(page);
  await expect(page).toHaveScreenshot("candy-level6-1280-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

/** 手機橫放的八列棋盤：格子維持 48px、整頁往下捲一點，不為了少捲而縮小。 */
test("visual：消消樂第 6 站手機橫放 844x390 light（固定棋盤）", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await seedCandy(page, 5);
  await page.goto("/games/candy-match");
  await stabilizeVisualPage(page, { theme: "light" });
  await openCandyLevel(page);
  await expect(page).toHaveScreenshot("landscape-candy-level6-844x390-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

test("visual：著色本畫布 390 light", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/games/coloring-book");
  await stabilizeVisualPage(page, { theme: "light" });
  await page.getByRole("button", { name: "開始塗", exact: true }).click();
  const card = page.getByRole("button", { name: /^著色：/ }).first();
  await card.click();
  await page.waitForSelector("canvas");
  await page.waitForFunction(
    () => !document.body.textContent?.includes("載入線稿中"),
  );
  await expect(page).toHaveScreenshot("coloring-canvas-390-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: [],
  });
});

/** 多多壽司屋固定 seed（只有測試會設）：同一盤托盤、同一串訂單，截圖可重現。 */
async function openDinoSushi(
  page: Page,
  width: number,
  height: number,
  theme: VisualTheme,
  classic = false,
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => {
    (window as unknown as { __dinoSushiSeed: number }).__dinoSushiSeed = 7;
  });
  if (classic) await pinClassicSushiDay(page);
  await page.goto("/games/dino-sushi");
  await stabilizeVisualPage(page, { theme });
  await expect(page.getByRole("heading", { name: "幫多多招待客人！" })).toBeVisible();
}

/** 照第 n 單的泡泡選飯、放料；serve 時順便送出並等多多吃完。 */
async function makeDinoOrder(page: Page, n: number, serve: boolean) {
  const label = await page.getByRole("img", { name: new RegExp(`^第 ${n} 單`) }).getAttribute("aria-label");
  const [base, ...toppings] = label!.split("想吃：")[1]!.split("、");
  await page.getByRole("button", { name: `選${base}`, exact: true }).click();
  for (const t of toppings) await page.getByRole("button", { name: `加${t}`, exact: true }).click();
  if (!serve) return;
  await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
  await expect(
    page.getByRole("img", { name: `吃完 ${n} 盤` }).or(page.getByTestId("dino-sushi-result")).first(),
  ).toBeVisible();
}

/** 標題頁只截卡片：抬頭的遊戲名稱與工具列另有基準。 */
for (const [width, height, theme] of [
  [390, 844, "light"],
  [1280, 800, "night"],
] as const) {
  test(`visual：多多壽司屋標題 ${width} ${theme}`, async ({ page }) => {
    await openDinoSushi(page, width, height, theme);
    await expect(page.getByTestId("dino-sushi")).toHaveScreenshot(`dino-sushi-title-${width}-${theme}.png`, {
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
    });
  });
}

/** 廚房：第 1 單做齊（泡泡全打勾、料位三格、托盤 2×4）。直向、橫向手機三欄、桌面夜間三欄。 */
for (const [width, height, theme] of [
  [390, 844, "light"],
  [844, 390, "light"],
  [1280, 800, "night"],
] as const) {
  test(`visual：多多壽司屋廚房 ${width}×${height} ${theme}（固定 seed）`, async ({ page }) => {
    await openDinoSushi(page, width, height, theme, true);
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    await makeDinoOrder(page, 1, false);
    await expect(page.getByTestId("dino-sushi")).toHaveScreenshot(
      `dino-sushi-kitchen-${width}x${height}-${theme}.png`,
      { maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02, animations: "disabled" },
    );
  });
}

/** 一般手機在瀏覽器裡：矮舞台的排隊站在多多右邊，抬頭單列。 */
test("visual：多多壽司屋廚房 393×659 light（矮舞台）", async ({ page }) => {
  await openDinoSushi(page, 393, 659, "light", true);
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await makeDinoOrder(page, 1, false);
  await expect(page.getByTestId("dino-sushi")).toHaveScreenshot("dino-sushi-kitchen-393x659-light.png", {
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
  });
});

test("visual：多多壽司屋第一次通關 393×659 light（主鈕帶著下一位朋友）", async ({ page }) => {
  await openDinoSushi(page, 393, 659, "light");
  await page.getByRole("button", { name: /^第 1 天/ }).click();
  for (let n = 1; n <= 5; n++) await makeDinoOrder(page, n, true);
  const result = page.getByTestId("dino-sushi-result");
  await expect(result.getByRole("button", { name: "開始第 2 天" }).locator("img")).toBeVisible();
  await expect(result).toHaveScreenshot("dino-sushi-result-next-day-393x659-light.png", {
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
  });
});

test("visual：多多壽司屋結算 390 light（5 單一次做對、三星）", async ({ page }) => {
  await openDinoSushi(page, 390, 844, "light", true);
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  for (let n = 1; n <= 5; n++) await makeDinoOrder(page, n, true);
  const result = page.getByTestId("dino-sushi-result");
  await expect(result.getByRole("img", { name: "拿到 3 顆星，共 3 顆" })).toBeVisible();
  await expect(result).toHaveScreenshot("dino-sushi-result-390-light.png", {
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
  });
});

/**
 * 小橘特快車：前窗是 canvas，一律定格（freeze）並關掉輕晃再錄，不錄行進中的前窗。
 * 預設大司機：速限牌、隧道、鐵橋、對向列車與指差確認只在大司機的路線上。
 */
async function openOrangeExpress(
  page: Page,
  [width, height, theme]: OrangeSize,
  hook: OrangeExpressHook = {},
  gaugeNumbers = false,
) {
  await page.setViewportSize({ width, height });
  await pinOrangeExpressDisplay(page, gaugeNumbers);
  await page.addInitScript((h) => {
    window.__orangeExpress = h;
  }, { freeze: true, driver: "big", clock: 0, ...hook } satisfies OrangeExpressHook);
  await page.goto("/games/orange-express");
  await stabilizeVisualPage(page, { theme });
  await expect(page.getByRole("button", { name: "開始開車" })).toBeVisible();
}

/** 改完狀態等兩個畫格，前窗與儀表都畫好了才截。 */
async function settleOrangeExpress(page: Page) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

/** 停好、開門、等乘客上完車再關門；最後一站關門就到結算。 */
async function serveOrangeStation(page: Page) {
  await jumpOrangeExpress(page, { progress: 0.65, speed: 0, freeze: false });
  await expect(page.getByTestId("orange-express-drive")).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("button", { name: "開門" }).click();
  // 乘客上車時按鈕寫「上車中」，上完才變「關門」。
  const close = page.getByRole("button", { name: "關門" });
  await expect(close).toBeVisible();
  await expect(close).not.toHaveAttribute("aria-disabled", "true");
  await close.click();
}

type OrangeSize = readonly [number, number, VisualTheme];
const PHONE: OrangeSize = [390, 844, "light"];
const PHONE_NIGHT: OrangeSize = [390, 844, "night"];
const DESKTOP: OrangeSize = [1280, 800, "light"];
const orangeShot = (theme: VisualTheme) =>
  ({ maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02, animations: "disabled" }) as const;

/** 標題選「自己開」：司機說明一起入鏡。只截遊戲本體，抬頭另有基準。 */
for (const size of [PHONE, PHONE_NIGHT, DESKTOP, [1280, 800, "night"] as const]) {
  const [width, , theme] = size;
  test(`visual：小橘特快車標題 ${width} ${theme}`, async ({ page }) => {
    await openOrangeExpress(page, size);
    await page.getByRole("radio", { name: /自己開/ }).click();
    await expect(page.getByTestId("orange-express-driver-note")).toBeVisible();
    await expect(page.getByTestId("orange-express-title")).toHaveScreenshot(
      `orange-express-title-${width}-${theme}.png`,
      orangeShot(theme),
    );
  });
}

/** 開車中截整個視窗：手機收起抬頭、橫拿時兩根桿夾前窗，都是這幾張要守的版面。 */
const ORANGE_DRIVE_SHOTS: readonly {
  id: string;
  label: string;
  patch: OrangeExpressHook;
  sizes: readonly OrangeSize[];
}[] = [
  { id: "power", label: "加速中 P3", patch: { progress: 0.3, speed: 0.5, power: 3 }, sizes: [PHONE, PHONE_NIGHT, DESKTOP] },
  {
    id: "approach",
    label: "進站停車目標條",
    patch: { progress: 0.5, speed: 0.3, brake: 2 },
    sizes: [PHONE, PHONE_NIGHT, DESKTOP, [844, 390, "light"]],
  },
  { id: "sign", label: "速限牌", patch: { progress: 0.045, speed: 0.5, power: 3 }, sizes: [PHONE] },
  { id: "tunnel", label: "隧道車內燈", patch: { progress: 0.14, speed: 0.4 }, sizes: [PHONE, PHONE_NIGHT] },
  { id: "bridge", label: "鐵橋喇叭提示", patch: { stationIndex: 1, progress: 0.13, speed: 0.4 }, sizes: [PHONE] },
  {
    id: "passing",
    label: "對向列車",
    patch: { stationIndex: 1, progress: 0.03, speed: 0.4, passing: 1.85 },
    sizes: [PHONE],
  },
  { id: "sea", label: "海邊", patch: { stationIndex: 2, progress: 0.035, speed: 0.4 }, sizes: [PHONE, DESKTOP] },
];

for (const shot of ORANGE_DRIVE_SHOTS) {
  for (const size of shot.sizes) {
    const [width, height, theme] = size;
    test(`visual：小橘特快車${shot.label} ${width}×${height} ${theme}（定格）`, async ({ page }) => {
      await openOrangeExpress(page, size);
      await startOrangeExpress(page, "自己開");
      await jumpOrangeExpress(page, shot.patch);
      await settleOrangeExpress(page);
      await expect(page).toHaveScreenshot(`orange-express-${shot.id}-${width}x${height}-${theme}.png`, orangeShot(theme));
    });
  }
}

/** 大司機的旅程：風景段時前窗上緣是路線條（站點地標章、章上等車的朋友、小橘與車上的 Bonbon）。 */
for (const size of [PHONE, PHONE_NIGHT, [375, 553, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車路線條 ${width}×${height} ${theme}（定格）`, async ({ page }) => {
    await openOrangeExpress(page, size);
    await startOrangeExpress(page, "自己開");
    // 橘子坡前第二段的開頭（賽跑已經過去、小鴨提示還沒出來），上緣是路線條。
    await jumpOrangeExpress(page, { stationIndex: 1, progress: -1.5, speed: 0.6, power: 4 });
    await expect(page.getByTestId("orange-express-route")).toBeVisible();
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-route-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

/**
 * 沿途事件（種子 0：遊樂園前小鴨、橘子坡前賽跑小狗與小鴨、回家前平交道與揮手的朋友）：
 * 車在事件的東西前約 25 公尺，提示掛在前窗上緣。
 */
const ORANGE_EVENT_SHOTS: readonly { id: string; label: string; patch: OrangeExpressHook }[] = [
  { id: "ducks", label: "小鴨過鐵軌", patch: { stationIndex: 0, progress: -0.582, speed: 0.2, power: 4 } },
  { id: "race", label: "跟小狗賽跑", patch: { stationIndex: 1, progress: -2.2, speed: 0.6, power: 2 } },
  { id: "crossing", label: "平交道", patch: { stationIndex: 2, progress: -1.96, speed: 0.6, power: 4 } },
  { id: "wave", label: "揮手的朋友", patch: { stationIndex: 2, progress: -0.557, speed: 0.6, power: 4 } },
];

for (const shot of ORANGE_EVENT_SHOTS) {
  test(`visual：小橘特快車沿途事件${shot.label} 390 light（定格）`, async ({ page }) => {
    await openOrangeExpress(page, PHONE, { eventSeed: 0 });
    await startOrangeExpress(page, "自己開");
    await jumpOrangeExpress(page, shot.patch);
    await expect(page.getByTestId("orange-express-windshield")).toHaveAttribute("data-event", shot.id);
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-event-${shot.id}-390x844-light.png`, orangeShot("light"));
  });
}

/** 揮手的朋友卡（PR-K1）：矮手機提示中，以及點了之後兩手舉高、冒愛心。減少動態讓卡片定住。 */
test("visual：小橘特快車揮手的朋友卡 375×553 light（減少動態）", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openOrangeExpress(page, [375, 553, "light"], { eventSeed: 0 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 2, progress: -0.557, speed: 0.6, power: 4 });
  await expect(page.getByTestId("orange-express-wave-friend")).toBeVisible();
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-wave-friend-375x553-light.png", orangeShot("light"));
});

test("visual：小橘特快車揮手的朋友做到了 390 light（減少動態）", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openOrangeExpress(page, PHONE, { eventSeed: 0 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 2, progress: -0.557, speed: 0.6, power: 4 });
  await page.getByRole("button", { name: "跟朋友揮手" }).click();
  await expect(page.getByTestId("orange-express-wave-friend")).toHaveAttribute("data-done", "true");
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-windshield")).toHaveScreenshot(
    "orange-express-wave-friend-done-390x844-light.png",
    orangeShot("light"),
  );
});

/** 夜間：提示膠囊、事件圖示的描邊在夜間主題下照樣看得清楚（前窗與卡片用固定美術色）。 */
test("visual：小橘特快車沿途事件揮手的朋友 390 night（定格）", async ({ page }) => {
  await openOrangeExpress(page, PHONE_NIGHT, { eventSeed: 0 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 2, progress: -0.557, speed: 0.6, power: 4 });
  await expect(page.getByTestId("orange-express-windshield")).toHaveAttribute("data-event", "wave");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-event-wave-390x844-night.png", orangeShot("night"));
});

test("visual：小橘特快車沿途事件小鴨 375×553（減少動態）", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openOrangeExpress(page, [375, 553, "light"], { eventSeed: 0 });
  await startOrangeExpress(page, "自己開");
  // 降速區起點（-0.772）之前：PR-I1 起過了降速區起點小鴨提示就收（來不及慢下來），要在那之前才拍得到提示。
  await jumpOrangeExpress(page, { stationIndex: 0, progress: -0.8, speed: 0.2, power: 4 });
  await expect(page.getByTestId("orange-express-windshield")).toHaveAttribute("data-event", "ducks");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-event-ducks-reduced-375x553-light.png", orangeShot("light"));
});

/** 開局任務卡：每位朋友站在自己那一站的地標章旁，下面一句「今天要去接…回家」。 */
for (const size of [PHONE, PHONE_NIGHT, [375, 553, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車任務卡 ${width}×${height} ${theme}`, async ({ page }) => {
    await openOrangeExpress(page, size, { mission: true });
    await startOrangeExpress(page, "自己開");
    await expect(page.getByTestId("orange-express-mission")).toBeVisible();
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-mission-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

test("visual：小橘特快車大司機實際動力填色 390 light", async ({ page }) => {
  await openOrangeExpress(page, PHONE);
  await startOrangeExpress(page, "自己開");
  await page.getByRole("slider", { name: "動力" }).locator('[data-notch="2"]').click();
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-power-lever")).toHaveScreenshot(
    "orange-express-power-effort-390-light.png",
    { maxDiffPixelRatio: 0.02, animations: "disabled" },
  );
});

/** 低齡桿面（小小司機）：兩根桿各三格、圖示加常駐底色、中間格只留兩盞燈；矮手機的前窗要變高。 */
for (const size of [PHONE, PHONE_NIGHT, [375, 553, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車小小司機 ${width}×${height} ${theme}（定格）`, async ({ page }) => {
    await openOrangeExpress(page, size, { driver: "little" });
    await startOrangeExpress(page, "自己開");
    await jumpOrangeExpress(page, { progress: 0.2, speed: 0.4, power: 2 });
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-little-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

/** 第一次進站示範的第二拍：停車目標條外圈亮、字換成「現在拉，停在綠區」、「停」那格亮外框（截圖停掉動畫）。PR-I1 起對準綠區中心，第二拍晚一點（0.58）。 */
for (const size of [PHONE, [375, 553, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車小小司機進站示範 ${width}×${height} ${theme}（定格）`, async ({ page }) => {
    await openOrangeExpress(page, size, { driver: "little", coach: true });
    await startOrangeExpress(page, "自己開");
    await jumpOrangeExpress(page, { progress: 0.58, speed: 0.45 });
    await expect(page.getByTestId("orange-express-stopbar")).toHaveAttribute("data-coach", "brake");
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-coach-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

test("visual：小橘特快車隧道 390 light（減少動態）", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openOrangeExpress(page, PHONE);
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { progress: 0.14, speed: 0.4 });
  await expect(page.getByTestId("orange-express-drive")).toHaveAttribute("data-reduced", "true");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-tunnel-reduced-390x844-light.png", orangeShot("light"));
});

test("visual：小橘特快車速度表數字 390 light（家長打開）", async ({ page }) => {
  await openOrangeExpress(page, PHONE, {}, true);
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { progress: 0.3, speed: 0.4 });
  const gauge = page.getByTestId("orange-express-gauge");
  await expect(gauge).toHaveAttribute("data-numbers", "true");
  await expect(gauge).toHaveScreenshot("orange-express-gauge-numbers-390-light.png", orangeShot("light"));
});

/** 小站長第二站紅燈：號誌下面紅燈亮、推著動力時燈箱外亮一圈，右上「紅燈，等一下」，對向列車開過來。 */
test("visual：小橘特快車小站長紅燈 390 light（定格）", async ({ page }) => {
  await openOrangeExpress(page, PHONE);
  await startOrangeExpress(page, "小站長");
  await jumpOrangeExpress(page, { stationIndex: 1, signal: "red", passing: 1.2, power: 3 });
  await expect(page.getByTestId("orange-express-windshield")).toHaveAttribute("data-signal-halo", "true");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-red-390x844-light.png", orangeShot("light"));
});

/**
 * 小站長在很矮的直式手機（PR-I2）：兩根桿拉長到兩列，喇叭與車門收進中間那格、燈收起，前窗從約 122px 變約 176px。
 * 進站中、指差確認月台題與停車目標條同時在，看兩者左右分開。
 */
test("visual：小橘特快車小站長 375×553 light（定格）", async ({ page }) => {
  await openOrangeExpress(page, [375, 553, "light"]);
  await startOrangeExpress(page, "小站長");
  await jumpOrangeExpress(page, { progress: 0.55, speed: 0.3, brake: 2 });
  await expect(page.getByTestId("orange-express-point")).toBeVisible();
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-captain-375x553-light.png", orangeShot("light"));
});

/**
 * 小站長矮手機的出發號誌（PR-I5）：紅燈等完、轉綠出「號誌，綠燈！」那一刻。燈箱撐到最小 14px 寬，
 * 看燈箱頂跟右上提示、號誌題鈕有沒有擠在一起。
 */
test("visual：小橘特快車小站長出發號誌 375×553 light（定格）", async ({ page }) => {
  await openOrangeExpress(page, [375, 553, "light"]);
  await startOrangeExpress(page, "小站長");
  await jumpOrangeExpress(page, { stationIndex: 1, section: 0, signal: "green", speed: 0 });
  await expect(page.getByTestId("orange-express-point")).toBeVisible();
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-captain-signal-375x553-light.png", orangeShot("light"));
});

/**
 * 場景自己會動（PR-J3）：時鐘釘在 1.2 秒，進站最後一段月台上 Bonbon 揮手、摩天輪轉了一點、樹冠搖、雲飄了一點。
 */
test("visual：小橘特快車月台上等車的朋友 390 light（時鐘釘住）", async ({ page }) => {
  await openOrangeExpress(page, PHONE, { clock: 1.2 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 0, progress: 0.62, speed: 0.25 });
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-windshield")).toHaveScreenshot(
    "orange-express-waiting-390x844-light.png",
    orangeShot("light"),
  );
});

/** 回家站（PR-J4）：小房子煙囪冒煙、海上浪線與帆船，月台上馬米（橘耳罩、棕衣服）揮手。時鐘釘 1 秒。 */
test("visual：小橘特快車回家站煙囪冒煙 390 light（時鐘釘住）", async ({ page }) => {
  await openOrangeExpress(page, PHONE, { clock: 1 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 2, progress: 0.6, speed: 0.25 });
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-windshield")).toHaveScreenshot(
    "orange-express-home-smoke-390x844-light.png",
    orangeShot("light"),
  );
});

/** 沿途事件做到時，小橘在前窗右下角探頭笑（PR-I2）；矮手機收起了儀表徽章，這是看得到表情的地方。 */
test("visual：小橘特快車做到事件的開心小橘 375×553 light（減少動態）", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openOrangeExpress(page, [375, 553, "light"], { eventSeed: 0 });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { stationIndex: 2, progress: -2.55, speed: 0.4, power: 2 });
  await page.getByTestId("orange-express-horn").click();
  await expect(page.getByTestId("orange-express-cheer")).toBeVisible();
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-cheer-375x553-light.png", orangeShot("light"));
});

/** 進步紀錄（PR-I3）：玩過幾趟後，標題路線名旁的沿途見聞（找到的上色、沒找到的虛線空圈）。 */
const JOURNAL_SEED = {
  courses: { big: { runs: 2, lastGreens: 2, bestGreens: 3, lastSmooth: 1 } },
  eventsDone: ["ducks", "race"],
  landmarks: ["ferris", "house"],
  goals: { big: "smooth" },
};

test("visual：小橘特快車標題沿途見聞 390 light", async ({ page }) => {
  await seedOrangeExpressJournal(page, JOURNAL_SEED);
  await openOrangeExpress(page, PHONE);
  await expect(page.getByTestId("orange-express-journal")).toBeVisible();
  await expect(page).toHaveScreenshot("orange-express-journal-title-390-light.png", orangeShot("light"));
});

/** 任務卡帶上一趟留下的小目標（PR-I3），矮手機也放得下。 */
for (const size of [PHONE, [375, 553, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車任務卡小目標 ${width}×${height} ${theme}`, async ({ page }) => {
    await seedOrangeExpressJournal(page, JOURNAL_SEED);
    await openOrangeExpress(page, size, { mission: true });
    await startOrangeExpress(page, "自己開");
    await expect(page.getByTestId("orange-express-mission-goal")).toBeVisible();
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-mission-goal-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

/** 小站長也有旅程（PR-I4）：開局任務卡三站六位朋友，章與頭像縮一號、一站兩位疊在一起，不撐出前窗。 */
for (const size of [PHONE, [320, 568, "light"] as const]) {
  const [width, height, theme] = size;
  test(`visual：小橘特快車小站長任務卡 ${width}×${height} ${theme}`, async ({ page }) => {
    await openOrangeExpress(page, size, { mission: true });
    await startOrangeExpress(page, "小站長");
    await expect(page.getByTestId("orange-express-mission")).toHaveAttribute("data-crowded", "true");
    await settleOrangeExpress(page);
    await expect(page).toHaveScreenshot(`orange-express-captain-mission-${width}x${height}-${theme}.png`, orangeShot(theme));
  });
}

/** 推了動力、煞車沒放、車不走：煞車桿「鬆」那格亮實線框、桿頂的字跟著亮（大司機）。 */
test("visual：小橘特快車先鬆煞車 390 light", async ({ page }) => {
  await openOrangeExpress(page, PHONE);
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { progress: 0.2, speed: 0, power: 2, brake: 2 });
  const brake = page.getByRole("slider", { name: "煞車" });
  await expect(brake.locator('[data-notch="0"]')).toHaveAttribute("data-next", "true", { timeout: 3000 });
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-cab")).toHaveScreenshot(
    "orange-express-release-390-light.png",
    orangeShot("light"),
  );
});

/** 小小司機：「鬆」格本來是虛線空格，提示時改實線＋黃框，跟旁邊藍綠的「停」分得開。 */
test("visual：小橘特快車小小司機先鬆煞車 390 light", async ({ page }) => {
  await openOrangeExpress(page, PHONE, { driver: "little" });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { progress: 0.2, speed: 0, power: 2, brake: 3 });
  const brake = page.getByRole("slider", { name: "煞車" });
  await expect(brake.locator('[data-notch="0"]')).toHaveAttribute("data-next", "true", { timeout: 3000 });
  await settleOrangeExpress(page);
  await expect(page.getByTestId("orange-express-cab")).toHaveScreenshot(
    "orange-express-release-little-390-light.png",
    orangeShot("light"),
  );
});

/** 直式矮手機：地標站在停車目標條右邊那一欄，不被條子蓋住（大司機，前窗只剩約 110px）。 */
test("visual：小橘特快車停好開門 375×553 light（矮手機地標）", async ({ page }) => {
  await openOrangeExpress(page, [375, 553, "light"], { progress: 0.65, speed: 0, freeze: false });
  await startOrangeExpress(page, "自己開");
  await expect(page.getByTestId("orange-express-drive")).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("button", { name: "開門" }).click();
  const close = page.getByRole("button", { name: "關門" });
  await expect(close).toBeVisible();
  await expect(close).not.toHaveAttribute("aria-disabled", "true");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-doors-375x553-light.png", orangeShot("light"));
});

test("visual：小橘特快車停好開門 390 light（乘客上完車）", async ({ page }) => {
  await openOrangeExpress(page, PHONE, { progress: 0.65, speed: 0, freeze: false });
  await startOrangeExpress(page, "自己開");
  await expect(page.getByTestId("orange-express-drive")).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("button", { name: "開門" }).click();
  // 不再定格：掛勾會把狀態重設回「停好、門關著」。乘客上完車後畫面本來就不動。
  const close = page.getByRole("button", { name: "關門" });
  await expect(close).toBeVisible();
  await expect(close).not.toHaveAttribute("aria-disabled", "true");
  await settleOrangeExpress(page);
  await expect(page).toHaveScreenshot("orange-express-doors-390x844-light.png", orangeShot("light"));
});

/** 大司機（2026-11-01 起沒有指差、鐵橋招呼）：第一站開門時按喇叭跟地標打招呼，三站綠區。 */
test("visual：小橘特快車結算 390 light（地標打招呼、三站綠區、事件章列）", async ({ page }) => {
  await openOrangeExpress(page, PHONE, { freeze: false });
  await startOrangeExpress(page, "自己開");
  await jumpOrangeExpress(page, { progress: 0.65, speed: 0, freeze: false });
  await expect(page.getByTestId("orange-express-drive")).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("button", { name: "開門" }).click();
  await page.getByTestId("orange-express-horn").click();
  const close = page.getByRole("button", { name: "關門" });
  await expect(close).not.toHaveAttribute("aria-disabled", "true");
  await close.click();
  await serveOrangeStation(page);
  await serveOrangeStation(page);
  const result = page.getByTestId("orange-express-result");
  // 大司機：事件章列取代計數列（跳站沒經過事件，章都上色、圓點都是空的）。
  await expect(result.getByTestId("orange-express-event-stamps")).toBeVisible();
  await expect(result).toHaveScreenshot("orange-express-result-390-light.png", orangeShot("light"));
});

test("visual：小橘特快車結算 390 night（開過頭，提示說原因）", async ({ page }) => {
  await openOrangeExpress(page, PHONE_NIGHT, { progress: 0.62, speed: 0, misses: 1, freeze: false });
  await startOrangeExpress(page, "慢慢看");
  await serveOrangeStation(page);
  const result = page.getByTestId("orange-express-result");
  await expect(result.getByRole("list", { name: "還能多拿星星" })).toContainText("不要開過頭");
  await expect(result).toHaveScreenshot("orange-express-result-390-night.png", orangeShot("night"));
});

/** 遊戲設定（共用對話框）列最多的一款：整個視窗截，抬頭要在遮罩底下。 */
test("visual：小橘特快車遊戲設定 390 light（司機切換）", async ({ page }) => {
  await openOrangeExpress(page, PHONE);
  await page.getByRole("button", { name: "遊戲設定" }).click();
  await expect(page.getByRole("dialog", { name: "遊戲設定" }).getByRole("radio", { name: "大司機" })).toBeVisible();
  await expect(page).toHaveScreenshot("orange-express-settings-390x844-light.png", orangeShot("light"));
});

test("visual：單集 ep-3 768 light", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/story/ep-3");
  await stabilizeVisualPage(page, { theme: "light" });
  const masks = volatileMasks(page, "story-ep-3");
  await assertMasksResolve(masks, "story-ep-3");
  await expect(page).toHaveScreenshot("story-ep-3-768-light.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
    animations: "disabled",
    mask: masks,
  });
});

/** 手機橫放（高 <500px）：播放器換成左圖右控制。其他有橫放版面的頁面在檔案後段的 LANDSCAPE_SHOTS。 */
const PLAYER_LANDSCAPE = { width: 844, height: 390, label: "844x390" };
const PLAYER_VIEWPORTS = [...(Object.keys(VIEWPORTS) as VisualViewportId[]).map((id) => VIEWPORTS[id]), PLAYER_LANDSCAPE];

/** 靜音把故事音檔停在第 21 秒，或從最後 0.2 秒播到結束。 */
async function seekStoryAudio(page: Page, target: "pause-at-21" | "play-to-end") {
  await page.locator("audio").evaluate(async (el, mode) => {
    const media = el as HTMLAudioElement;
    media.muted = true;
    media.pause();
    if (media.readyState < HTMLMediaElement.HAVE_METADATA) {
      await new Promise<void>((resolve, reject) => {
        media.addEventListener("loadedmetadata", () => resolve(), { once: true });
        media.addEventListener("error", () => reject(new Error("audio error")), { once: true });
        media.load();
      });
    }
    const event = mode === "play-to-end" ? "ended" : "seeked";
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error(`${event} timeout`)), 10_000);
      media.addEventListener(
        event,
        () => {
          window.clearTimeout(timeout);
          resolve();
        },
        { once: true },
      );
      media.currentTime = mode === "play-to-end" ? Math.max(0, media.duration - 0.2) : 21;
      if (mode === "play-to-end") void media.play();
    });
    media.pause();
  }, target);
}

/** 播放頁首圖載完才抓品牌中文字型；等它換好再截，才不會有時截到系統字。 */
async function waitForPlayerFonts(page: Page) {
  await expect(page.locator('main[data-brand-fonts="ready"]')).toBeAttached({ timeout: 15_000 });
}

/**
 * 播放器（DESIGN.md §播放器狀態、VIS-GAP-1）：停在 ep-3 第 21 秒，畫面固定是第 2 張插圖＋那一句字幕。
 * 不按播放、不等音檔跑：讀到 metadata 就暫停、seek，`seeked` 之後才截，跟播放時機無關。
 */
for (const viewport of PLAYER_VIEWPORTS) {
  for (const theme of THEMES) {
    test(`visual：播放器 ep-3 ${viewport.label} ${theme}（暫停在第 21 秒）`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/story/ep-3/play");
      await stabilizeVisualPage(page, { theme });
      await waitForPlayerFonts(page);
      await seekStoryAudio(page, "pause-at-21");
      await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible();
      await expect.poll(() => page.locator('[aria-hidden="false"] img').getAttribute("alt")).toMatch(/第 2 頁/);
      await expect(page.locator('[aria-hidden="false"] img')).toHaveJSProperty("complete", true);
      await expect(page).toHaveScreenshot(`story-player-${viewport.label}-${theme}.png`, {
        maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
        animations: "disabled",
      });
    });
  }
}

/** 慢速網路先看到的樣子：手機版封面到了、品牌中文字型還沒到，中文先用系統字，版面要跟換好字之後一樣。 */
for (const viewport of [VIEWPORTS.mobile, PLAYER_LANDSCAPE]) {
  test(`visual：播放器 ep-3 ${viewport.label} light（品牌字型到之前）`, async ({ page }) => {
    // 攔在 context：stabilizeVisualPage 會重新載入，那次由 service worker 去抓，page.route 攔不到。
    await page.context().route(/(huninn|gensen)[^/]*\.woff2$/, (route) => route.abort());
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/story/ep-3/play");
    await stabilizeVisualPage(page, { theme: "light" });
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible();
    const cover = page.locator('[aria-hidden="false"] img');
    await expect(cover).toHaveJSProperty("complete", true);
    expect(await cover.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/\/01-mobile\.avif$/);
    await expect(page.locator("main[data-brand-fonts]")).toHaveCount(0);
    await expect(page).toHaveScreenshot(`story-player-system-font-${viewport.label}-light.png`, {
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
    });
  });
}

/**
 * 播放完成（DESIGN.md §播放器狀態 第 3 態）：唯一有自己版面、三顆按鈕的狀態，主次與 390 寬換行只能靠截圖守。
 * 從最後 0.2 秒靜音播到結束，等「再聽一次」出現；「接著聽」在凍結資料下固定是 ep-1。
 */
for (const viewport of PLAYER_VIEWPORTS) {
  test(`visual：播放器 ep-3 播放完成 ${viewport.label} light`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/story/ep-3/play");
    await stabilizeVisualPage(page, { theme: "light" });
    await waitForPlayerFonts(page);
    await seekStoryAudio(page, "play-to-end");
    await expect(page.getByRole("button", { name: "再聽一次" })).toBeVisible();
    await expect(page.getByText(/^接著聽：/)).toBeVisible();
    await expect(page).toHaveScreenshot(`story-player-ended-${viewport.label}-light.png`, {
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
    });
  });
}

// 元件級 baseline：高度不隨資料變動，圖小且真的看得完，容差不會被面積稀釋。
for (const shot of COMPONENT_SHOTS) {
  for (const theme of THEMES) {
    test(`visual：${shot.name} ${theme}`, async ({ page }) => {
      await page.setViewportSize(shot.viewport ?? { width: 1280, height: 900 });
      await shot.seed?.(page);
      await page.goto(shot.path);
      await stabilizeVisualPage(page, { theme });
      await shot.prepare?.(page);
      const target = shot.locator(page);
      await expect(
        target,
        `visual.spec：元件 ${shot.id} 的錨點失效，截不到東西。`,
      ).toHaveCount(1);
      const masks = shot.masks?.(page) ?? [];
      if (masks.length) await assertMasksResolve(masks, shot.id);
      const shotName = shot.viewport
        ? `${shot.id}-${shot.viewport.width}-${theme}.png`
        : `${shot.id}-${theme}.png`;
      await expect(target).toHaveScreenshot(shotName, {
        maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
        animations: "disabled",
        mask: masks,
      });
    });
  }
}

// Landing 專用全覽：首頁三段各自留 390/1280 × light/night baseline。
// 避免全頁截圖只覆蓋第一個內部 scroll-snap panel。
for (const viewportId of Object.keys(VIEWPORTS) as VisualViewportId[]) {
  for (const theme of THEMES) {
    const viewport = VIEWPORTS[viewportId];
    test(`visual：Landing 三段 ${viewport.label} ${theme}`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/");
      await stabilizeVisualPage(page, { theme });

      for (const segment of LANDING_SEGMENTS) {
        await page.locator(`#${segment.anchorId}`).scrollIntoViewIfNeeded();
        await page.waitForTimeout(80);
        // 夜色遮罩與嘟嘟表情跟著捲到的段落切換；等兩者都換好再截，
        // 不然平行跑時會截到前一段的狀態（2026-10-25：landing-health-390-night 錄成冷色遮罩）。
        await expect(
          page.locator(`[data-active-segment="${segment.anchorId}"]`),
        ).toBeAttached();
        const emotion = DUDU_EMOTION_LABEL[DUDU_EMOTION_BY_SEGMENT[segment.id]];
        await expect(
          page.getByRole("button", { name: `小紅豆金龜車：${emotion}` }),
        ).toBeVisible();
        await expect(page).toHaveScreenshot(
          `landing-${segment.id}-${viewport.label}-${theme}.png`,
          {
            fullPage: false,
            maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
            animations: "disabled",
          },
        );
      }
    });
  }
}

// 頂欄 IA／980 斷點：只截 header，避免全頁噪音。實測無集數文案，不需 mask。
for (const viewport of NAV_BREAKPOINT_VIEWPORTS) {
  test(`visual：頂欄導覽 ${viewport.label} light`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/");
    await stabilizeVisualPage(page, { theme: "light" });
    const header = page.locator("header").first();
    await expect(header).toHaveScreenshot(
      `site-nav-${viewport.label}-light.png`,
      {
        animations: "disabled",
        maxDiffPixelRatio: 0.02,
      },
    );
  });
}

/** 2026-09-05 產品覆寫：內頁左下 KidsPlayDock 已刪，clip baseline 一併移除。 */
test("visual：留言頁頂欄 active 1280 light", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/feedback");
  await stabilizeVisualPage(page, { theme: "light" });
  await expect(
    page.getByRole("link", { name: "留言", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const header = page.locator("header").first();
  await expect(header).toHaveScreenshot("site-nav-feedback-1280-light.png", {
    animations: "disabled",
    maxDiffPixelRatio: 0.02,
  });
});

/**
 * 手機橫放一個畫面放得下（e2e/landscape-fit.spec.ts 量位置，這裡守版面）：整個視窗都截，
 * 抬頭、卡片與按鈕的相對位置才看得到。
 */
const LANDSCAPE_SHOTS: readonly { id: string; path: string; prepare: (page: Page) => Promise<void> }[] = [
  {
    id: "candy-title",
    path: "/games/candy-match",
    prepare: (page) => expect(page.getByRole("list", { name: "玩法三步驟" })).toBeVisible(),
  },
  {
    id: "dino-sushi-title",
    path: "/games/dino-sushi",
    prepare: (page) => expect(page.getByRole("button", { name: /^開始/ })).toBeVisible(),
  },
  {
    id: "orange-express-title",
    path: "/games/orange-express",
    prepare: async (page) => {
      await page.getByRole("radio", { name: /自己開/ }).click();
      await expect(page.getByTestId("orange-express-driver-note")).toBeVisible();
    },
  },
  {
    id: "not-found",
    path: "/this-page-does-not-exist",
    prepare: (page) => expect(page.getByRole("link", { name: "回故事屋" })).toBeVisible(),
  },
  {
    id: "adventures",
    path: "/adventures",
    prepare: (page) => expect(page.locator("[data-map-stage]")).toHaveAttribute("style", /scale/),
  },
  {
    id: "adventures-car-park",
    path: "/adventures/car-park",
    prepare: (page) => expect(page.locator("[data-hotspot-id]").first()).toBeVisible(),
  },
];

for (const { id, path, prepare } of LANDSCAPE_SHOTS) {
  for (const theme of THEMES) {
    test(`visual：手機橫放 ${id} 844x390 ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: PLAYER_LANDSCAPE.width, height: PLAYER_LANDSCAPE.height });
      await page.addInitScript(() => sessionStorage.setItem("cc-universe-entry-played", "1"));
      await page.goto(path);
      await stabilizeVisualPage(page, { theme });
      await prepare(page);
      await expect(page).toHaveScreenshot(`landscape-${id}-844x390-${theme}.png`, {
        maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
        animations: "disabled",
      });
    });
  }
}

/**
 * 英文版 `/en`：手機 390 日夜；首頁另加 320（短說明在這個寬度折成兩行）。
 * 單集與播放器用 ep-6：凍結資料裡只有它有英文稿。
 */
const ENGLISH_SHOTS: readonly {
  id: string;
  path: string;
  width?: number;
  fullPage?: boolean;
  prepare?: (page: Page) => Promise<void>;
}[] = [
  { id: "home", path: "/en" },
  { id: "home", path: "/en", width: 320 },
  { id: "stories", path: "/en/stories", fullPage: true },
  { id: "story-ep-6", path: "/en/story/ep-6", fullPage: true },
  { id: "characters", path: "/en/characters" },
  {
    id: "player-ep-6",
    path: "/en/story/ep-6/play",
    prepare: (page) => expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible(),
  },
  {
    id: "drawer",
    path: "/en/stories",
    prepare: (page) => page.getByRole("button", { name: "Menu", exact: true }).click(),
  },
];

for (const { id, path, width = 390, fullPage = false, prepare } of ENGLISH_SHOTS) {
  for (const theme of THEMES) {
    test(`visual：英文版 ${id} ${width} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
      await page.goto(path);
      await stabilizeVisualPage(page, { theme });
      await prepare?.(page);
      await expect(page).toHaveScreenshot(`en-${id}-${width}-${theme}.png`, {
        fullPage,
        maxDiffPixelRatio: theme === "night" ? 0.03 : 0.02,
        animations: "disabled",
      });
    });
  }
}

test("visual：內頁不顯示 KidsPlayDock", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/stories");
  await stabilizeVisualPage(page, { theme: "light" });
  await expect(page.getByRole("navigation", { name: "去玩" })).toHaveCount(0);
});

/**
 * Intro 核心畫面 baseline。舞台是橫向 2.5D 視差帶（Phase 3b 起為預設）：走
 * reduced-motion 讓四層 strip 停在 translateX(-33.333%) 的起點、主角不浮動，
 * 畫面才是確定的。舊的 poster／ready／greeting 三態是 3D 舞台的東西，已隨
 * 預設切換一併退役。
 */
const INTRO_VISUAL_VIEWPORTS = [
  { width: 1440, height: 900, label: "1440x900" },
  { width: 390, height: 844, label: "390x844" },
] as const;

test.describe("Intro visual baselines", () => {
  test.skip(!INTRO_PORTAL_ENABLED, "產品已關掉開場；baseline 仍保留");

for (const viewport of INTRO_VISUAL_VIEWPORTS) {
  test(`visual：Intro ${viewport.label} parallax`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/intro");
    await stabilizeVisualPage(page, { theme: "light" });
    const hero = page.locator("[data-hero-world]");
    await expect(hero).toHaveAttribute("data-stage", "parallax");
    await expect(hero.locator("[data-hero-parallax]")).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
    await expect(hero).toHaveAttribute("data-scene-state", "ready");
    await expect(hero.locator("canvas")).toHaveCount(0);
    await expect(page).toHaveScreenshot(`intro-parallax-${viewport.label}-light.png`, {
      fullPage: false,
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
    });
  });
}
});
