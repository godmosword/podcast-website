import { type Browser, expect, test } from "@playwright/test";
import { PLAYER_IMAGE_ERROR_LABEL } from "../lib/player/player-audible";

/**
 * 播放頁插圖的退回（2026-11-04）：<picture> 遇到 AVIF 404 不會自己退回 JPG，ep-33～36 因此破圖。
 * 現代格式載入失敗就改用 JPG；JPG 也失敗才顯示插圖錯誤提示。
 */
test.describe("播放頁插圖退回", () => {
  // Service Worker 發的請求 page.route 攔不到。
  test.use({ serviceWorkers: "block" });

  test("AVIF 404：改用 JPG 顯示，不出現錯誤訊息", async ({ page }) => {
    await page.route("**/stories/ep-3/marked/*.avif", (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("/story/ep-3/play");
    const image = page.locator("picture img").first();
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 15_000 })
      .toBeGreaterThan(0);
    expect(await image.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\.jpg/);
    await expect(page.getByText(PLAYER_IMAGE_ERROR_LABEL)).toHaveCount(0);
  });

  test("首圖不等播放器的 JS：初始 HTML 就有，播放器接手後也只下載一次（看板 3-1）", async ({ page, request }) => {
    const html = await (await request.get("/story/ep-39/play")).text();
    expect(html).toMatch(/<img[^>]*src="\/stories\/ep-39\/marked\/01\.jpg"[^>]*fetchPriority="high"/i);

    const coverRequests: string[] = [];
    page.on("request", (req) => {
      if (/\/stories\/ep-39\/marked\/01\.(avif|webp|jpg)$/.test(new URL(req.url()).pathname)) {
        coverRequests.push(req.url());
      }
    });
    await page.goto("/story/ep-39/play");
    // 播放器接手：控制列出現、骨架的 aria-busy 消失。
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    const image = page.locator("picture img").first();
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 15_000 })
      .toBeGreaterThan(0);
    expect(coverRequests).toHaveLength(1);
  });

  test("首圖先到、中文字型後到：首圖還在下載時不抓品牌中文字型，之後會換回品牌字", async ({ page }) => {
    let releaseCover = () => {};
    const coverHeld = new Promise<void>((resolve) => {
      releaseCover = resolve;
    });
    await page.route("**/stories/ep-39/marked/01.avif", async (route) => {
      await coverHeld;
      await route.continue();
    });
    const brandFonts: string[] = [];
    page.on("request", (req) => {
      if (/(huninn|gensen)[^/]*\.woff2$/.test(new URL(req.url()).pathname)) brandFonts.push(req.url());
    });
    await page.goto("/story/ep-39/play", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
    // 播放器已經接手、標題與字幕都在畫面上，字型仍要讓首圖先走。
    await page.waitForTimeout(1_500);
    expect(brandFonts).toEqual([]);

    releaseCover();
    await expect(page.locator('main[data-brand-fonts="ready"]')).toBeAttached({ timeout: 15_000 });
    expect(brandFonts.length).toBeGreaterThan(0);
    const family = await page.getByRole("heading", { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family).toContain("gensenRounded");
  });

  for (const { name, viewport, file } of [
    { name: "手機直放", viewport: { width: 390, height: 844 }, file: "01-mobile.avif" },
    { name: "手機橫放", viewport: { width: 844, height: 390 }, file: "01-mobile.avif" },
    { name: "平板", viewport: { width: 768, height: 1024 }, file: "01.avif" },
    { name: "桌機", viewport: { width: 1280, height: 800 }, file: "01.avif" },
  ]) {
    test(`${name}只下載一張封面：${file}`, async ({ page }) => {
      const covers: string[] = [];
      page.on("request", (req) => {
        const { pathname } = new URL(req.url());
        if (/\/stories\/ep-39\/marked\/01[^/]*$/.test(pathname)) covers.push(pathname);
      });
      await page.setViewportSize(viewport);
      await page.goto("/story/ep-39/play");
      await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
      const image = page.locator("picture img").first();
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 15_000 })
        .toBeGreaterThan(0);
      expect(covers).toEqual([`/stories/ep-39/marked/${file}`]);
    });
  }

  test("JPG 也 404：才顯示插圖載入失敗", async ({ page }) => {
    await page.route("**/stories/ep-3/marked/*.{avif,webp,jpg}", (route) => route.fulfill({ status: 404, body: "" }));
    await page.route("**/_next/image**", (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("/story/ep-3/play");
    await expect(page.getByText(PLAYER_IMAGE_ERROR_LABEL)).toBeVisible({ timeout: 15_000 });
  });
});

/**
 * 看板 3-1 設計審：骨架（關 JS＝只有伺服器輸出）和播放器接手後的插圖框要一樣大，
 * 桌機有字幕帶時也一樣，接手那一刻插圖才不會縮一截。
 */
test.describe("播放頁骨架與播放器插圖對齊", () => {
  test.use({ serviceWorkers: "block" });

  const VIEWPORTS = [
    { name: "桌機 1280×800（有字幕帶）", width: 1280, height: 800 },
    { name: "手機 390×844", width: 390, height: 844 },
  ];

  async function imageBox(browser: Browser, viewport: { width: number; height: number }, javaScriptEnabled: boolean) {
    const context = await browser.newContext({ viewport, javaScriptEnabled, serviceWorkers: "block" });
    try {
      const page = await context.newPage();
      await page.goto("/story/ep-39/play");
      if (javaScriptEnabled) {
        await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
      }
      const box = await page.locator("picture img").first().boundingBox();
      if (!box) throw new Error("找不到插圖");
      return box;
    } finally {
      await context.close();
    }
  }

  for (const viewport of VIEWPORTS) {
    test(viewport.name, async ({ browser }) => {
      const skeleton = await imageBox(browser, viewport, false);
      const player = await imageBox(browser, viewport, true);
      for (const key of ["x", "y", "width", "height"] as const) {
        expect(Math.abs(skeleton[key] - player[key]), key).toBeLessThanOrEqual(1);
      }
    });
  }

  test("夜間：骨架底色跟播放器夜間一樣", async ({ browser }) => {
    const background = async (javaScriptEnabled: boolean) => {
      // 系統深色＝主題「跟系統」時走夜間（主題腳本與 ThemeProvider 同一條規則）。
      const context = await browser.newContext({ javaScriptEnabled, colorScheme: "dark", serviceWorkers: "block" });
      try {
        const page = await context.newPage();
        await page.goto("/story/ep-39/play");
        if (javaScriptEnabled) {
          await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
        } else {
          // 關 JS 時主題腳本不會跑，直接設 <html data-theme> 模擬它在第一次繪製前的結果。
          await page.evaluate(() => document.documentElement.setAttribute("data-theme", "night"));
        }
        // 骨架與播放器的根節點都帶 data-captions。
        return await page.locator("[data-captions]").first().evaluate((el) => getComputedStyle(el).backgroundImage);
      } finally {
        await context.close();
      }
    };
    expect(await background(false)).toBe(await background(true));
  });
});
