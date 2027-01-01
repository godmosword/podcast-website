import { expect, type Page, test } from "@playwright/test";
import { bringCardIntoView, expectBackAtCard, storyLink } from "./story-return";

/** 孩子每按一下就看到、聽到自己剛選的東西：主題直達、播放鍵在第一屏、一按就播。 */
test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });

const topic = (page: Page) => page.getByRole("button", { name: "選擇主題" });
const firstCard = (page: Page) => page.locator('main [data-story-list="catalog"] > li a').first();

async function fontsReady(page: Page) {
  await expect(page.locator('main[data-brand-fonts="ready"]')).toHaveCount(1, { timeout: 15_000 });
}

/** 選了什麼、第一個符合的故事，都完整在頂欄以下的畫面裡。 */
async function expectResultsOnScreen(page: Page) {
  await expect(async () => {
    await expect(topic(page)).toBeInViewport({ ratio: 1 });
    await expect(firstCard(page)).toBeInViewport({ ratio: 1 });
    const nav = (await page.locator("header").first().boundingBox())!;
    const pickers = (await page.locator("[data-story-pickers]").boundingBox())!;
    expect(pickers.y).toBeGreaterThanOrEqual(nav.y + nav.height - 1);
  }).toPass({ timeout: 10_000 });
}

/** 記下頁面上每一個播過的音檔；播放器接手的那個不在 DOM 裡，只能這樣看。 */
async function watchAudio(page: Page) {
  await page.addInitScript(() => {
    const store = window as unknown as { played: HTMLMediaElement[] };
    store.played = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (!store.played.includes(this)) store.played.push(this);
      return play.call(this);
    };
  });
}
const playing = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { played: HTMLMediaElement[] }).played
      .filter((el) => !el.paused)
      .map((el) => ({ time: el.currentTime, muted: el.muted })),
  );

test.describe("點主題直接看到符合的故事", () => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 664 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test(`首頁「好習慣故事」 ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.getByRole("link", { name: "好習慣故事" }).first().click();
      await expect(topic(page)).toContainText("生活好習慣");
      await fontsReady(page);
      await expectResultsOnScreen(page);
    });
  }

  test("直接開主題連結也一樣；沒有篩選時照舊從主圖開始", async ({ page }) => {
    await page.goto("/stories?tag=生活好習慣");
    await fontsReady(page);
    await expectResultsOnScreen(page);

    await page.goto("/stories");
    await fontsReady(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("在頁面上用選單選主題，也看得到第一個故事", async ({ page }) => {
    await page.goto("/stories");
    await fontsReady(page);
    await topic(page).evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
    await topic(page).click();
    await page.getByRole("option", { name: "生活好習慣" }).click();
    await expect(topic(page)).toContainText("生活好習慣");
    await expectResultsOnScreen(page);
  });

  test("孩子自己捲過之後，上一頁、回故事屋都不會被拉回來", async ({ page }) => {
    await page.goto("/stories?tag=生活好習慣");
    await fontsReady(page);
    await expectResultsOnScreen(page);
    await bringCardIntoView(page, "ep-15");
    await storyLink(page, "ep-15").tap();
    await expect(page).toHaveURL(/\/story\/ep-15$/);
    await page.goBack();
    await expect(storyLink(page, "ep-15")).toBeInViewport({ ratio: 1 });

    await bringCardIntoView(page, "ep-15");
    await storyLink(page, "ep-15").tap();
    await page.getByRole("link", { name: "回故事屋" }).click();
    await expectBackAtCard(page, "ep-15");
  });
});

test.describe("第一屏看得到整顆播放鍵", () => {
  // 標題加副標最長的幾集，和只有封面的一集。
  const slugs = ["ep-13", "ep-25", "ep-35", "ep-36", "ep-45"];
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 664 },
  ]) {
    test(`${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const slug of slugs) {
        await page.goto(`/story/${slug}`);
        await fontsReady(page);
        await expect(page.locator(`main a[href="/story/${slug}/play"]`)).toBeInViewport({ ratio: 1 });
        const cover = (await page.getByRole("img", { name: /封面$/ }).first().boundingBox())!;
        expect(Math.abs(cover.width - cover.height), "封面維持正方形").toBeLessThanOrEqual(1);
      }
    });
  }
});

test.describe("按「開始看故事」就開始播", () => {
  test.beforeEach(({ page }) => watchAudio(page));
  const start = (page: Page, slug: string) => page.locator(`main a[href="/story/${slug}/play"]`);

  test("一按就出聲，只有一個聲音；關掉就停", async ({ page }) => {
    await page.goto("/story/ep-15");
    await start(page, "ep-15").tap();
    await expect(page).toHaveURL(/\/story\/ep-15\/play$/);
    await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeVisible({ timeout: 15_000 });
    await expect.poll(async () => (await playing(page))[0]?.time ?? 0).toBeGreaterThan(0.3);
    const now = await playing(page);
    expect(now).toHaveLength(1);
    expect(now[0]!.muted).toBe(false);

    await page.getByRole("link", { name: "關閉" }).click();
    await expect(page).toHaveURL(/\/story\/ep-15$/);
    await expect.poll(() => playing(page)).toEqual([]);
  });

  test("直接開播放頁、重新整理都維持安靜", async ({ page }) => {
    await page.goto("/story/ep-15/play");
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(500);
    expect(await playing(page)).toEqual([]);

    await page.goto("/story/ep-15");
    await start(page, "ep-15").tap();
    await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(500);
    expect(await playing(page)).toEqual([]);
  });

  test("聽到一半再回來：從上次的地方接著播", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "cheche:progress",
        JSON.stringify({ continue: { slug: "ep-15", page: 1, time: 60, updatedAt: Date.now() } }),
      );
    });
    await page.goto("/story/ep-15");
    await start(page, "ep-15").tap();
    await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeVisible({ timeout: 15_000 });
    await expect.poll(async () => (await playing(page))[0]?.time ?? 0).toBeGreaterThan(60);
    expect((await playing(page))[0]!.time).toBeLessThan(90);
  });

  test("睡前定時照常停下這個聲音，按「繼續聽」接著播", async ({ page }) => {
    await page.clock.install();
    await page.goto("/story/ep-15");
    await start(page, "ep-15").tap();
    await expect.poll(async () => (await playing(page))[0]?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0.3);
    await page.getByRole("button", { name: "睡前定時" }).click();
    await page.getByRole("menuitemradio", { name: "睡前 15 分" }).click();
    await page.clock.fastForward(15 * 60_000 + 1_000);
    const resume = page.getByRole("button", { name: "繼續聽" });
    await expect(resume).toBeVisible();
    expect(await playing(page)).toEqual([]);
    await resume.click();
    await expect.poll(async () => (await playing(page)).length).toBe(1);
  });

  test("播放器還沒出來就離開：聲音不留在背景", async ({ page }) => {
    await page.goto("/story/ep-15");
    await expect(start(page, "ep-15")).toBeVisible();
    // 換頁資料卡住，停在單集頁時改點別的地方。
    await page.route(/\/story\/ep-15\/play/, () => {});
    await start(page, "ep-15").tap();
    await expect.poll(async () => (await playing(page)).length).toBe(1);
    // 等不及再按一次，不會從頭再來或變成兩個聲音。
    await start(page, "ep-15").tap();
    expect(await page.evaluate(() => (window as unknown as { played: unknown[] }).played.length)).toBe(1);
    await page.getByRole("link", { name: "回故事屋" }).click();
    await expect(page).toHaveURL(/\/stories$/);
    await expect.poll(() => playing(page)).toEqual([]);
  });

  test("播放器的程式載不下來：聲音會停", async ({ page }) => {
    await page.goto("/story/ep-15");
    await expect(start(page, "ep-15")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
    await start(page, "ep-15").tap();
    await expect.poll(() => page.evaluate(() => (window as unknown as { played: unknown[] }).played.length)).toBe(1);
    await expect(page.getByRole("button", { name: /^(播放|暫停)$/ })).toHaveCount(0);
    await expect.poll(() => playing(page), { timeout: 15_000 }).toEqual([]);
  });

  test("音檔載不下來：說清楚並給重試，不會一直轉圈", async ({ page }) => {
    await page.route(/\/stories\/ep-15\/audio/, (route) => route.abort());
    await page.goto("/story/ep-15");
    await start(page, "ep-15").tap();
    await expect(page.getByRole("button", { name: "重新嘗試" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[class*="skeleton"]')).toHaveCount(0);
  });
});
