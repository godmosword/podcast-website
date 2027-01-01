import { expect, test, type Page } from "@playwright/test";
import subtitles from "../data/subtitles/ep-39.json";
import { BRAND_FONTS_STORAGE_KEY } from "../lib/deferred-brand-font";

/**
 * 中文字型切成很多段（app/fonts/brand）：第一頁只抓自己用到的段，之後背景再把全站常用的段抓齊（PERF-04）。
 * 上限算換好字之前開始抓的所有字型，含拉丁字型。
 */
const FONT_BUDGET_KB = 450;

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });

const firstVisit = (page: Page) => page.locator("html[data-brand-fonts-cold]");

/** 背景抓齊常用段之後才會記下來。 */
async function waitForCommonFonts(page: Page) {
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), BRAND_FONTS_STORAGE_KEY), { timeout: 15_000 })
    .toBe("1");
}

function trackBrandFonts(page: Page): string[] {
  const files: string[] = [];
  page.on("request", (request) => {
    const file = new URL(request.url()).pathname.split("/").at(-1)!;
    if (/^(huninn|gensen)-.*\.woff2$/.test(file)) files.push(file);
  });
  return files;
}

for (const path of ["/", "/story/ep-39", "/story/ep-39/play"]) {
  test(`${path} 第一次打開，換好字之前抓的字型不超過 ${FONT_BUDGET_KB}KB`, async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver(() => {
        const ready = document.querySelector('main[data-brand-fonts="ready"]');
        if (ready) (window as { fontsReadyAt?: number }).fontsReadyAt ??= performance.now();
      }).observe(document, { attributes: true, childList: true, subtree: true });
    });
    await page.goto(path);
    await expect(page.locator('main[data-brand-fonts="ready"]')).toBeAttached({ timeout: 15_000 });
    const fonts = await page.evaluate(() => {
      const readyAt = (window as { fontsReadyAt?: number }).fontsReadyAt!;
      return (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
        .filter((entry) => entry.name.includes(".woff2") && entry.responseEnd <= readyAt)
        .map((entry) => ({ name: entry.name, bytes: entry.encodedBodySize }));
    });
    expect(fonts.filter((font) => /\/(huninn|gensen)-/.test(font.name)).length).toBeGreaterThan(0);
    expect(fonts.reduce((sum, font) => sum + font.bytes, 0) / 1024).toBeLessThanOrEqual(FONT_BUDGET_KB);
  });
}

test("第一次來：圖片先到才抓字型，抓齊後一次換好；再來就直接用品牌字", async ({ page }) => {
  let releaseImages = () => {};
  const imagesHeld = new Promise<void>((resolve) => {
    releaseImages = resolve;
  });
  await page.route("**/_next/image**", async (route) => {
    await imagesHeld;
    await route.continue();
  });
  const brandFonts = trackBrandFonts(page);

  await page.goto("/characters", { waitUntil: "domcontentloaded" });
  await expect(firstVisit(page)).toHaveCount(1);
  await page.waitForTimeout(1_500);
  expect(brandFonts).toEqual([]);

  releaseImages();
  await expect(firstVisit(page)).toHaveCount(0, { timeout: 8_000 });
  expect(brandFonts.length).toBeGreaterThan(0);

  await waitForCommonFonts(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(firstVisit(page)).toHaveCount(0);
});

test("看完首頁，背景抓齊常用段之後：點別頁、播放字幕都不用再抓字型", async ({ page }) => {
  const brandFonts = trackBrandFonts(page);
  await page.goto("/");
  await waitForCommonFonts(page);
  const loaded = brandFonts.length;

  const captions = subtitles.map((cue) => cue.text).join("");
  expect(await page.evaluate((text) => document.fonts.check("400 1rem huninn", text), captions)).toBe(true);

  await page.getByRole("button", { name: /選單/ }).click();
  await page.getByRole("navigation", { name: "網站選單" }).getByRole("link", { name: "角色圖鑑" }).click();
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(brandFonts.length).toBe(loaded);
});
