import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * 手機橫放的播放器：左圖右控制（2026-12 全站審核 UX-01）。
 * 以前控制列放底下，844×390 的插圖只剩 186px，字幕又壓住一半。
 */
const VIEWPORTS = [
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
];
const SIZES = ["sm", "md", "lg"] as const;
/** ep-3 是多圖集；ep-43 是單封面集（翻頁鈕的位置留空）。 */
const MULTI = "ep-3";
const SINGLE = "ep-43";
const MIN_TARGET = 48;

type Box = { x: number; y: number; width: number; height: number };

test.use({ serviceWorkers: "block" });

async function box(locator: Locator): Promise<Box> {
  const rect = await locator.boundingBox();
  expect(rect).not.toBeNull();
  return rect!;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.5 &&
  b.x < a.x + a.width - 0.5 &&
  a.y < b.y + b.height - 0.5 &&
  b.y < a.y + a.height - 0.5;

async function openAt(page: Page, slug: string, seconds: number) {
  await page.goto(`/story/${slug}/play`);
  await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible();
  await page.locator("audio").evaluate(async (el, time) => {
    const media = el as HTMLAudioElement;
    media.muted = true;
    if (media.readyState < HTMLMediaElement.HAVE_METADATA) {
      await new Promise<void>((resolve, reject) => {
        media.addEventListener("loadedmetadata", () => resolve(), { once: true });
        media.addEventListener("error", () => reject(new Error("audio error")), { once: true });
        media.load();
      });
    }
    await new Promise<void>((resolve) => {
      media.addEventListener("seeked", () => resolve(), { once: true });
      media.currentTime = time;
    });
    media.pause();
  }, seconds);
  await expect(page.locator('[data-role="current"]')).toBeVisible();
}

const picture = (page: Page) => page.locator('[aria-hidden="false"] img');

/** object-fit: contain 之後真正畫出來的插圖範圍。 */
async function paintedPicture(page: Page): Promise<Box> {
  await expect(picture(page)).toHaveJSProperty("complete", true);
  return picture(page).evaluate((el) => {
    const img = el as HTMLImageElement;
    const frame = img.parentElement!.parentElement!.getBoundingClientRect();
    const scale = Math.min(frame.width / img.naturalWidth, frame.height / img.naturalHeight);
    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;
    return {
      x: frame.x + (frame.width - width) / 2,
      y: frame.y + (frame.height - height) / 2,
      width,
      height,
    };
  });
}

for (const viewport of VIEWPORTS) {
  test.describe(`手機橫放 ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    for (const slug of [MULTI, SINGLE]) {
      test(`${slug}：插圖夠大，標題、字幕和按鈕都不壓到插圖`, async ({ page }) => {
        await openAt(page, slug, 21);
        const image = await paintedPicture(page);
        expect(image.height).toBeGreaterThanOrEqual(viewport.height * 0.8);

        const caption = page.locator('[data-role="current"]');
        const items = [caption, page.getByRole("heading", { level: 1 }), page.getByRole("slider")];
        for (const item of items) expect(overlaps(image, await box(item))).toBe(false);

        const targets = page.locator("[data-captions] button:visible, [data-captions] a:visible");
        const names = await targets.evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
        for (const [index, name] of names.entries()) {
          if (name === "上一頁" || name === "下一頁") continue;
          const rect = await box(targets.nth(index));
          expect(Math.min(rect.width, rect.height), `${name} 的大小`).toBeGreaterThanOrEqual(MIN_TARGET - 0.5);
          expect(overlaps(image, rect), `${name} 壓到插圖`).toBe(false);
          expect(rect.x + rect.width, `${name} 超出畫面`).toBeLessThanOrEqual(viewport.width);
          expect(rect.y + rect.height, `${name} 超出畫面`).toBeLessThanOrEqual(viewport.height);
        }
      });
    }

    test("會歸零的「停止」和「下一張」、「重複播放」和「上一張」至少隔 8px", async ({ page }) => {
      await openAt(page, MULTI, 21);
      const [repeat, previous, next, stop] = await Promise.all(
        ["重複播放", "上一張插圖", "下一張插圖", "停止"].map((name) => box(page.getByRole("button", { name }))),
      );
      expect(stop!.x - (next!.x + next!.width)).toBeGreaterThanOrEqual(8 - 0.5);
      expect(previous!.x - (repeat!.x + repeat!.width)).toBeGreaterThanOrEqual(8 - 0.5);
    });

    test("三種字級的長字幕都夾在工具列和進度條中間", async ({ page }) => {
      await openAt(page, MULTI, 21);
      const caption = page.locator('[data-role="current"]');
      const sizeButton = page.getByRole("button", { name: /^字幕字級/ });
      const region = {
        top: (await box(sizeButton)).y + (await box(sizeButton)).height,
        bottom: (await box(page.getByRole("slider"))).y,
      };
      for (let step = 0; step < SIZES.length; step += 1) {
        // 全站最長的一句字幕（26 字）也不能壓到按鈕。
        await caption.evaluate((el) => {
          el.textContent = "小藍巴士說可是救護車剛剛去救援另外一位受傷的小朋友了";
        });
        const rect = await box(caption);
        expect(rect.y).toBeGreaterThanOrEqual(region.top - 0.5);
        expect(rect.y + rect.height).toBeLessThanOrEqual(region.bottom + 0.5);
        await sizeButton.click();
      }
    });

    test("音檔載入失敗：提示和重新嘗試不壓到工具列與進度條", async ({ page }) => {
      await page.route("**/audio.mp3", (route) => route.abort());
      await page.goto(`/story/${MULTI}/play`);
      await page.getByRole("button", { name: "播放", exact: true }).click();
      const alert = page.locator('[data-captions] [role="alert"]');
      await expect(alert).toBeVisible();
      const tool = await box(page.getByRole("button", { name: "睡前定時" }));
      const notice = await box(alert);
      expect(notice.y).toBeGreaterThanOrEqual(tool.y + tool.height);
      expect(notice.y + notice.height).toBeLessThanOrEqual((await box(page.getByRole("slider"))).y + 0.5);
    });

    test("聽完畫面：每顆按鈕都在畫面裡", async ({ page }) => {
      await openAt(page, MULTI, 21);
      await page.locator("audio").evaluate((el) => {
        const media = el as HTMLAudioElement;
        media.currentTime = media.duration - 0.2;
        void media.play();
      });
      await expect(page.getByRole("button", { name: "再聽一次" })).toBeVisible();
      for (const item of [
        page.getByText("故事聽完囉"),
        page.getByRole("button", { name: "再聽一次" }),
        page.getByRole("link", { name: "回故事屋" }),
        page.getByText(/^接著聽：/),
        page.getByRole("button", { name: "想聊一下" }),
      ]) {
        const rect = await box(item);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height);
      }
    });

    test("睡前定時選單（含取消）整個在畫面裡，選項夠大", async ({ page }) => {
      // 夜色詢問只在亮色主題跳出；19:00–06:00 會自動轉夜色，不固定的話晚上跑就會失敗。
      await page.addInitScript(() => {
        localStorage.setItem(
          "cheche:progress",
          JSON.stringify({ preferences: { theme: "light", nightPromptDismissed: false } }),
        );
      });
      await openAt(page, MULTI, 21);
      const timer = page.getByRole("button", { name: "睡前定時" });
      await timer.click();
      await page.getByRole("menuitemradio", { name: "睡前 15 分" }).click();
      await page.getByRole("button", { name: "不用了" }).click();
      await timer.click();
      const cancel = page.getByRole("menu").getByRole("button");
      await expect(cancel).toBeVisible();
      const menu = await box(page.getByRole("menu"));
      expect(menu.x).toBeGreaterThanOrEqual(0);
      expect(menu.x + menu.width).toBeLessThanOrEqual(viewport.width);
      expect(menu.y + menu.height).toBeLessThanOrEqual(viewport.height);
      for (const option of [cancel, page.getByRole("menuitemradio", { name: "睡前 45 分" })]) {
        const rect = await box(option);
        expect(rect.height).toBeGreaterThanOrEqual(MIN_TARGET);
        // 矮畫面選單會伸到進度條的位置：選項底邊也要點得到自己，不能點到進度條。
        const hit = await page.evaluate(
          ([x, y]) => document.elementFromPoint(x!, y!)?.textContent,
          [rect.x + rect.width / 2, rect.y + rect.height - 4],
        );
        expect(hit).toBe(await option.textContent());
      }
    });
  });
}

test("關掉字幕後，點插圖左右兩側可以翻頁，右欄不會誤觸", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openAt(page, MULTI, 21);
  await page.getByRole("button", { name: /^字幕：/ }).click();
  const slider = await box(page.getByRole("slider"));
  const next = await box(page.getByRole("button", { name: "下一頁" }));
  const previous = await box(page.getByRole("button", { name: "上一頁" }));
  expect(overlaps(next, slider)).toBe(false);
  expect(overlaps(previous, next)).toBe(false);
  expect(next.x + next.width).toBeLessThanOrEqual(slider.x);
  await expect(picture(page)).toHaveAttribute("alt", /第 2 頁/);
  await page.mouse.click(next.x + next.width / 2, 195);
  await expect(picture(page)).toHaveAttribute("alt", /第 3 頁/);
});

test("載入前的骨架和播放器的插圖在同一個位置", async ({ browser, page }) => {
  const viewport = { width: 844, height: 390 };
  // 關掉 JavaScript 就停在伺服器輸出的骨架。
  const context = await browser.newContext({ viewport, javaScriptEnabled: false });
  const before = await context.newPage();
  await before.goto(`/story/${MULTI}/play`);
  const skeleton = await box(before.locator('[aria-busy="true"] img'));
  await context.close();

  await page.setViewportSize(viewport);
  await openAt(page, MULTI, 0.5);
  expect(await box(picture(page))).toEqual(skeleton);
});
