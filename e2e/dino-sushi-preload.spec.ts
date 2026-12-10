import { expect, test, type Page, type Route } from "@playwright/test";
import { pinClassicSushiDay } from "./helpers/dino-sushi";

/**
 * 看板 3-2：壽司屋的店面與食材等標題封面載完才預載，不跟封面搶頻寬；
 * 素材沒好不進可操作的廚房，但也不會一直卡在標題頁。
 */

// Service Worker 發的請求 page.route 攔不到。
test.use({ serviceWorkers: "block" });

const isKitchenAsset = (url: URL) => /^\/games\/v2\/dino-sushi\/(shop|food)\/sm\//.test(url.pathname);
const isTitleCover = (url: URL) =>
  url.pathname === "/_next/image" && (url.searchParams.get("url") ?? "").includes("/dino-sushi/cover.");

/** 攔住符合的請求，呼叫 release 才放行。 */
async function hold(page: Page, match: (url: URL) => boolean) {
  let release: () => void = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(match, async (route: Route) => {
    await released;
    await route.continue().catch(() => {});
  });
  return release;
}

test.beforeEach(async ({ page }) => {
  await pinClassicSushiDay(page);
});

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("標題封面還沒載完時不抓店面與食材，載完才開始", async ({ page }) => {
  const kitchenRequests: string[] = [];
  page.on("request", (req) => {
    if (isKitchenAsset(new URL(req.url()))) kitchenRequests.push(req.url());
  });
  const releaseCover = await hold(page, isTitleCover);
  await page.goto("/games/dino-sushi", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "開始幫多多做壽司" })).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(kitchenRequests).toHaveLength(0);

  releaseCover();
  await expect.poll(() => kitchenRequests.length, { timeout: 10_000 }).toBeGreaterThan(20);
});

test("按開始時素材還沒好：先顯示準備中，素材好了才進廚房", async ({ page }) => {
  const releaseWall = await hold(page, (url) => url.pathname.endsWith("/shop/sm/wall.webp"));
  // 被攔住的預載圖會拖住 load 事件，只等 DOM。
  await page.goto("/games/dino-sushi", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();

  await expect(page.getByText("準備中…")).toBeVisible();
  // 讀屏另外念「準備中」；鈕的名字不變，孩子再按一次還是同一顆
  await expect(page.getByRole("status").filter({ hasText: "準備中，馬上開始" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "開始幫多多做壽司" })).toBeVisible();
  await expect(page.getByRole("region", { name: "砧板" })).toHaveCount(0);

  releaseWall();
  await expect(page.getByRole("region", { name: "砧板" })).toBeVisible({ timeout: 10_000 });
});

test("素材一直沒好也不會卡在標題頁：等滿上限就進廚房", async ({ page }) => {
  // 不放行：模擬某張圖一直載不完。
  await hold(page, (url) => url.pathname.endsWith("/shop/sm/wall.webp"));
  await page.goto("/games/dino-sushi", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  // 從點完才開始算：上限 2.5 秒是從按下那一刻算的，這裡只會量得比較短
  const pressedAt = Date.now();
  // 等的時候再按一次：不重來、不延長。
  await expect(page.getByText("準備中…")).toBeVisible();
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await expect(page.getByRole("region", { name: "砧板" })).toBeVisible({ timeout: 10_000 });
  // 上限 2.5 秒：不會太早放行；上界寬一點，機器慢的時候不誤報。
  const waited = Date.now() - pressedAt;
  expect(waited).toBeGreaterThanOrEqual(2_000);
  expect(waited).toBeLessThan(8_000);
});

test("等素材時改去看貼紙書：素材好了也不把孩子帶進廚房", async ({ page }) => {
  const releaseWall = await hold(page, (url) => url.pathname.endsWith("/shop/sm/wall.webp"));
  await page.goto("/games/dino-sushi", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await expect(page.getByText("準備中…")).toBeVisible();
  await page.getByRole("button", { name: /^貼紙書/ }).click();
  await expect(page.getByText("準備中…")).toBeHidden();
  releaseWall();
  await page.waitForTimeout(3_000);
  await expect(page.getByRole("region", { name: "砧板" })).toHaveCount(0);
});

test("等素材時改點自由做：素材好了進自由做，不是先按的那一天", async ({ page }) => {
  const releaseWall = await hold(page, (url) => url.pathname.endsWith("/shop/sm/wall.webp"));
  await page.goto("/games/dino-sushi", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await expect(page.getByText("準備中…")).toBeVisible();
  await page.getByRole("button", { name: "自由做" }).click();
  releaseWall();
  await expect(page.getByRole("region", { name: "砧板" })).toBeVisible({ timeout: 10_000 });
  // 自由做：沒有排隊、沒有客人座位
  await expect(page.locator("[data-customer-queue]")).toHaveCount(0);
  await expect(page.locator("[data-customer-seat]")).toHaveCount(0);
});
