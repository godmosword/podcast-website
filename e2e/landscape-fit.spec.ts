import { expect, type Locator, type Page, test } from "@playwright/test";
import { dismissCandyIntro } from "./candy-helpers";
import { pinClassicSushiDay } from "./helpers/dino-sushi";
import { pinTheme } from "./visual-helpers";

/**
 * 手機橫放：小遊戲（開頭與遊戲中）、404、冒險地圖都要一個畫面放得下。
 * 斷點與視窗跟播放器（#458、story-player-landscape.spec.ts）同一組。
 */
const VIEWPORTS = [
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
];
/** iPhone 橫放開 Safari：上面的分頁列和網址列還在時，只剩約 340 高。 */
const SAFARI_BARS = { width: 844, height: 340 };
type Insets = { top: number; right: number; bottom: number; left: number };
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
/** iPhone 橫放：左右瀏海、底部 Home 指示條。568、667 寬的手機有實體 Home 鍵，沒有安全區。 */
const PHONE_INSETS: Insets = { top: 0, right: 59, bottom: 21, left: 59 };
const LAYOUTS = [
  ...VIEWPORTS.map((viewport) => ({ viewport, insets: NO_INSETS, label: `${viewport.width}×${viewport.height}` })),
  ...[...VIEWPORTS.filter(({ width }) => width >= 800), SAFARI_BARS].map((viewport) => ({
    viewport,
    insets: PHONE_INSETS,
    label: `${viewport.width}×${viewport.height} 有瀏海`,
  })),
];
const MIN_TARGET = 48;
/** 消消樂 6×6 棋盤在 320、340 高的橫放放不下 48px 的格子，寧可小一點也要整盤看得到；375 高起一律 48px。 */
const minCandyCell = (height: number) => (height < 375 ? 40 : MIN_TARGET);

test.use({ serviceWorkers: "block" });

async function box(locator: Locator) {
  const rect = await locator.boundingBox();
  expect(rect, `${locator} 沒有畫出來`).not.toBeNull();
  return rect!;
}

/** 十站都過關、家長已打開挑戰玩法：地圖最滿、任務最多樣的狀態。 */
async function seedCandyClear(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "cheche:progress",
      JSON.stringify({
        gameProfile: { version: 5, medals: { "candy-match": Array(10).fill(7) } },
        preferences: {
          theme: "light",
          gameKit: { kidsMode: true, candyMatchMode: "easy", candyMatchChallengeUnlocked: true, voiceEnabled: false },
        },
      }),
    );
  });
}

type Rect = { x: number; y: number; width: number; height: number };
/** 兩塊蓋在一起的寬與高（沒蓋到是負數或 0）。 */
function overlapOf(a: Rect, b: Rect) {
  return {
    x: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
    y: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  };
}

async function openMap(page: Page, path: string) {
  await page.addInitScript(() => sessionStorage.setItem("cc-universe-entry-played", "1"));
  await page.goto(path);
  await expect(page.getByRole("application", { name: /車車樂園互動地圖/ })).toBeVisible();
  await expect(page.locator("[data-map-stage]")).toHaveAttribute("style", /scale/);
}

for (const { viewport, insets, label } of LAYOUTS) {
  /** 整個在畫面裡，也不在瀏海、指示條下面。 */
  const expectVisible = async (locator: Locator, minTarget = MIN_TARGET) => {
    await expect(locator).toBeVisible();
    const rect = await box(locator);
    const name = (await locator.getAttribute("aria-label")) ?? (await locator.textContent()) ?? "";
    expect(rect.y, `「${name}」上緣`).toBeGreaterThanOrEqual(insets.top - 0.5);
    expect(rect.x, `「${name}」左緣`).toBeGreaterThanOrEqual(insets.left - 0.5);
    expect(rect.x + rect.width, `「${name}」右緣`).toBeLessThanOrEqual(viewport.width - insets.right + 0.5);
    expect(rect.y + rect.height, `「${name}」下緣`).toBeLessThanOrEqual(viewport.height - insets.bottom + 0.5);
    if (minTarget) {
      expect(Math.min(rect.width, rect.height), `「${name}」的大小`).toBeGreaterThanOrEqual(minTarget - 0.5);
    }
    return rect;
  };
  const expectAllVisible = async (locator: Locator, count: number, minTarget = MIN_TARGET) => {
    await expect(locator).toHaveCount(count);
    for (const item of await locator.all()) await expectVisible(item, minTarget);
  };
  const expectNoScroll = async (page: Page) => {
    const over = await page.evaluate(() => {
      const root = document.documentElement;
      return { x: root.scrollWidth - root.clientWidth, y: root.scrollHeight - root.clientHeight };
    });
    expect(over.x, "頁面可以左右捲").toBeLessThanOrEqual(1);
    expect(over.y, "頁面可以上下捲").toBeLessThanOrEqual(1);
  };
  const expectHeader = async (page: Page, backTarget = MIN_TARGET) => {
    await expectVisible(page.getByRole("link", { name: "回遊樂園" }), backTarget);
    await expectVisible(page.locator("main header").getByRole("button").last());
  };

  test.describe(`手機橫放 ${label}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page, browserName }) => {
      if (insets !== NO_INSETS) {
        test.skip(browserName !== "chromium", "只有 Chromium 能模擬 env(safe-area-inset-*)");
        const session = await page.context().newCDPSession(page);
        await session.send("Emulation.setSafeAreaInsetsOverride", { insets });
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      // 19:00–06:00（CI 是 UTC）會自動轉夜色，固定日間才不會因時間不同。
      await pinTheme(page, "light");
    });

    test("繪本塗塗鴉封面：「開始塗」不用捲就看得到", async ({ page }) => {
      await page.goto("/games/coloring-book");
      await expectVisible(page.getByRole("button", { name: "開始塗", exact: true }));
      await expectHeader(page);
      await expectNoScroll(page);
    });

    test("繪本塗塗鴉畫布：畫紙夠大，色票和工具都在畫面裡", async ({ page }) => {
      await page.goto("/games/coloring-book");
      await page.getByRole("button", { name: "開始塗", exact: true }).click();
      await page.getByRole("button", { name: "著色：恐龍車多多", exact: true }).click();
      await expect(page.getByRole("button", { name: "蠟筆", exact: true })).toBeEnabled();
      const paper = await expectVisible(page.locator("canvas").first(), 0);
      expect(paper.height, "畫紙高").toBeGreaterThanOrEqual(viewport.height * 0.65);
      for (const name of ["蠟筆", "填滿", "擦掉", "復原", "關閉聲音"]) {
        await expectVisible(page.getByRole("button", { name, exact: true }).last());
      }
      const colours = page.getByRole("listbox", { name: "著色色盤" }).getByRole("option");
      await expectAllVisible(colours, 12);
      const reference = await expectVisible(page.getByRole("button", { name: /參考彩圖/ }).first());
      for (const colour of await colours.all()) {
        const rect = await box(colour);
        const apart =
          rect.x + rect.width <= reference.x + 0.5 ||
          reference.x + reference.width <= rect.x + 0.5 ||
          rect.y + rect.height <= reference.y + 0.5 ||
          reference.y + reference.height <= rect.y + 0.5;
        expect(apart, "參考彩圖蓋到色票").toBe(true);
      }
      await expectNoScroll(page);
    });

    test("多多壽司屋標題：八天、開始、自由做、貼紙書都在畫面裡", async ({ page }) => {
      await page.goto("/games/dino-sushi");
      await expectAllVisible(page.getByRole("button", { name: /^第 \d 天/ }), 8);
      for (const name of ["開始幫多多做壽司", "自由做", /^貼紙書/]) {
        await expectVisible(page.getByRole("button", { name }));
      }
      await expectHeader(page);
      await expectNoScroll(page);
    });

    test("多多壽司屋廚房：飯、料、送餐都在畫面裡", async ({ page }) => {
      await page.addInitScript(() => {
        (window as Window & { __dinoSushiSeed?: number }).__dinoSushiSeed = 7;
      });
      await pinClassicSushiDay(page);
      await page.goto("/games/dino-sushi");
      await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
      for (const name of ["選握壽司", "選軍艦", "選手捲"]) await expectVisible(page.getByRole("button", { name }));
      await page.getByRole("button", { name: "選握壽司" }).click();
      await expectAllVisible(page.getByRole("group", { name: "壽司料" }).getByRole("button"), 8);
      await expectVisible(page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }));
      await expectHeader(page);
      await expectNoScroll(page);
    });

    test("車車消消樂標題：「開始」整顆在畫面裡", async ({ page }) => {
      await page.goto("/games/candy-match");
      await expectVisible(page.getByRole("button", { name: "開始冒險" }));
      await expectHeader(page);
      await expectNoScroll(page);
    });

    test("車車消消樂地圖：大開始鈕和十個站都在畫面裡", async ({ page }) => {
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: "開始冒險" }).click();
      const map = page.getByTestId("candy-match-map");
      await expectVisible(map.getByRole("button", { name: /^開始：第 1 站/ }));
      await expectAllVisible(map.getByRole("button", { name: /^第 \d+ 站/ }), 10);
      await expectNoScroll(page);
    });

    test("車車消消樂局內：任務介紹、整個棋盤和道具都在畫面裡", async ({ page }) => {
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: "開始冒險" }).click();
      await page.getByRole("button", { name: /^開始：第 1 站/ }).click();
      await expectVisible(page.getByTestId("candy-match-intro").getByText("開始！"), 0);
      await dismissCandyIntro(page);
      const board = page.getByTestId("candy-match-board");
      const rect = await expectVisible(board, 0);
      await expectAllVisible(board.getByRole("button"), 36, minCandyCell(viewport.height));
      for (const name of [/^泡泡/, /^掃把/, /^提示/]) {
        const prop = await expectVisible(page.getByRole("button", { name }));
        expect(prop.x, "道具壓到棋盤").toBeGreaterThanOrEqual(rect.x + rect.width);
      }
      const replay = await expectVisible(page.getByRole("button", { name: /再聽一次/ }));
      expect(replay.x + replay.width, "任務卡壓到棋盤").toBeLessThanOrEqual(rect.x);
      await expectHeader(page);
      await expectNoScroll(page);
    });

    test("車車消消樂選了道具：說明不擠開棋盤，「取消」按得到", async ({ page }) => {
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: "開始冒險" }).click();
      await page.getByRole("button", { name: /^開始：第 1 站/ }).click();
      await dismissCandyIntro(page);
      const board = page.getByTestId("candy-match-board");
      const before = await box(board);
      await page.getByRole("button", { name: /^泡泡/ }).click();
      const cancel = await expectVisible(page.getByRole("button", { name: "取消" }));
      const after = await expectVisible(board, 0);
      expect(after.x, "棋盤被擠開").toBeCloseTo(before.x, 0);
      expect(cancel.x + cancel.width, "取消壓到棋盤").toBeLessThanOrEqual(after.x);
      await expectNoScroll(page);
    });

    test("車車消消樂多目標與挑戰玩法：地圖不用捲，任務介紹的「開始！」與道具在第一屏", async ({ page }) => {
      await seedCandyClear(page);
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: "開始冒險" }).click();
      const map = page.getByTestId("candy-match-map");
      await expectAllVisible(map.getByRole("radio"), 2);
      const modes = [...(await map.getByRole("radio").all()), map.getByRole("button", { name: "家長工具" })];
      const [easy, hard, adult] = await Promise.all(modes.map((mode) => box(mode)));
      expect(hard!.x - easy!.x - easy!.width, "輕鬆、挑戰的間距").toBeGreaterThanOrEqual(7.5);
      expect(adult!.x - hard!.x - hard!.width, "挑戰、家長的間距").toBeGreaterThanOrEqual(7.5);
      await expectAllVisible(map.getByRole("button", { name: /^第 \d+ 站/ }), 10);
      await expectVisible(map.getByText("怎麼拿三星？"), 0);
      await expectNoScroll(page);
      const start = map.getByRole("button", { name: /^再玩一次：第 10 站/ });
      await expectVisible(start);
      await start.click();
      await expectVisible(page.getByTestId("candy-match-intro").getByText("開始！"), 0);
      await dismissCandyIntro(page);
      for (const name of [/^泡泡/, /^掃把/, /^提示/]) await expectVisible(page.getByRole("button", { name }));
      // 八列的棋盤要捲一點，但格子不能為了少捲而縮小
      const cell = await box(page.getByTestId("candy-match-board").getByRole("button").first());
      expect(Math.min(cell.width, cell.height), "格子太小").toBeGreaterThanOrEqual(minCandyCell(viewport.height) - 0.5);
    });

    for (const level of ["慢慢看", "自己開", "小站長"]) {
      test(`小橘特快車標題（選「${level}」）：難度卡和按鈕都在畫面裡，司機膠囊只有一行`, async ({ page }) => {
        await page.goto("/games/orange-express");
        const card = page.getByRole("radio", { name: new RegExp(level) });
        await card.click();
        await expect(card).toBeChecked();
        await expectAllVisible(page.getByRole("radio", { name: /慢慢看|自己開|小站長/ }), 3);
        for (const name of ["開始開車", "怎麼玩"]) await expectVisible(page.getByRole("button", { name, exact: true }));
        // 「司機：…」膠囊不管選哪一張都在「自己開」卡片裡。
        const chip = page.getByTestId("orange-express-driver-note").locator("em");
        const lines = await chip.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        });
        expect(lines, "司機膠囊換行").toBe(1);
        const chipBox = await box(chip);
        const cardBox = await box(page.getByRole("radio", { name: /自己開/ }));
        expect(chipBox.x).toBeGreaterThanOrEqual(cardBox.x + 4);
        expect(chipBox.x + chipBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width - 4);
        await expectHeader(page);
        await expectNoScroll(page);
      });
    }

    test("小橘特快車駕駛台：桿、門、喇叭都在畫面裡", async ({ page }) => {
      await page.goto("/games/orange-express");
      await page.getByRole("radio", { name: /自己開/ }).click();
      await page.getByRole("button", { name: "開始開車" }).click();
      const cab = page.getByTestId("orange-express-drive");
      await expect(cab).toBeVisible();
      for (const item of await cab.getByRole("button").all()) await expectVisible(item, 0);
      for (const lever of await cab.getByRole("slider").all()) await expectVisible(lever, 0);
      // 駕駛台抬頭原本就收成 44px，把高度留給前窗。
      await expectHeader(page, 44);
      await expectNoScroll(page);
    });

    test("404：標題和「回故事屋」在畫面裡", async ({ page }) => {
      await page.goto("/this-page-does-not-exist");
      await expectVisible(page.getByRole("heading", { level: 1, name: "這裡還沒有故事" }), 0);
      await expectVisible(page.getByRole("link", { name: "回故事屋" }));
    });

    test("冒險地圖：五座島、木牌和控制鈕都在畫面裡", async ({ page }) => {
      await openMap(page, "/adventures");
      await expectAllVisible(page.locator('[data-map-stage] [class*="tileLabel"]'), 5, 0);
      await expectAllVisible(page.locator("[data-map-stage] button[data-zone]"), 5, 0);
      const controls = [];
      for (const name of [/^回樂園/, /^放大地圖/, /^縮小地圖/]) {
        controls.push(await expectVisible(page.getByRole("button", { name })));
      }
      const labels = [];
      for (const label of await page.locator('[data-map-stage] [class*="tileLabel"]').all()) labels.push(await box(label));
      // 第一次來才有的提示、右上的太陽，都不能蓋到島名；太陽也不能躲在控制鈕後面。
      const hint = await expectVisible(page.locator('[class*="tapHint"]').filter({ hasText: "點一座島，飛過去玩" }).first(), 0);
      const sun = await box(page.locator('img[class*="sun"]'));
      const covers = [...labels.map((label) => [hint, label]), ...[...labels, ...controls].map((other) => [sun, other])];
      for (const [front, back] of covers) {
        const overlap = overlapOf(front!, back!);
        expect(Math.min(overlap.x, overlap.y), "提示或太陽蓋到別的東西").toBeLessThanOrEqual(0.5);
      }
      await expectNoScroll(page);
    });

    test("車車樂園島內：地標牌、島名和控制鈕都在畫面裡", async ({ page }) => {
      await openMap(page, "/adventures/car-park");
      const signs = page.locator("[data-hotspot-id]");
      await expect(signs.first()).toBeVisible();
      const rects = [];
      for (const sign of await signs.all()) rects.push(await expectVisible(sign));
      // 牌子左右各有 5px 透明的觸控外框，重疊 10px 以內眼睛看是分開的。
      for (const [i, a] of rects.entries()) {
        for (const b of rects.slice(i + 1)) {
          const sameRow = Math.abs(a.y - b.y) < a.height / 2;
          if (sameRow) expect(overlapOf(a, b).x, "同一排的地標牌疊在一起").toBeLessThanOrEqual(10);
        }
      }
      await expectVisible(page.locator('[data-map-stage] [class*="tileLabel"]').filter({ hasText: "車車樂園" }), 0);
      for (const name of [/^回樂園/, /^放大地圖/, /^縮小地圖/, "來這裡逛逛"]) {
        await expectVisible(page.getByRole("button", { name }));
      }
      await expectNoScroll(page);
    });
  });
}
