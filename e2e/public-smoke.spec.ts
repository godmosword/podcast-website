import { expect, test, type Page } from "@playwright/test";
import { PROGRESS_STORAGE_KEY } from "../lib/progress-store";

/**
 * Production release gate for the public site. Keep this suite deliberately
 * separate from smoke.spec.ts: the latter is also the gameplay regression
 * suite and must not become a required deploy check for this audit.
 */
const PUBLIC_ROUTES = [
  "/",
  "/stories",
  "/topic",
  "/characters",
  "/about",
  "/for-parents/articles",
  "/for-parents/overseas-travel",
  "/for-parents/articles/vision-care-1",
  "/newsletter",
  "/newsletter/2026-11-06",
  "/newsletter/2026-11-03",
  "/newsletter/2026-10-30",
  "/newsletter/2026-10-28",
  "/newsletter/2026-10-23",
  "/newsletter/2026-10-20",
  "/newsletter/2026-10-16",
  "/newsletter/2026-10-13",
  "/newsletter/2026-10-09",
  "/for-parents/play-map/collections",
  "/subscribe",
  "/legal",
  "/privacy",
  "/story/ep-3",
  "/story/ep-3/play",
  "/adventures",
  "/en",
  "/en/stories",
  "/en/story/ep-4",
  "/en/story/ep-4/play",
  "/en/characters",
  "/en/about",
] as const;

/** 英文標題加副標最長的集數，用來檢查矮手機第一屏。 */
const LONGEST_ENGLISH_HEADINGS = ["ep-12", "ep-23", "ep-27", "ep-36"] as const;

function collectRuntimeFailures(page: Page): string[] {
  const failures: string[] = [];
  page.on("pageerror", (error: Error) => {
    failures.push(`pageerror: ${error.message}`);
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (
      url.origin === new URL("http://127.0.0.1:3000").origin &&
      response.status() >= 400 &&
      !url.pathname.startsWith("/_vercel/insights/")
    ) {
      failures.push(`same-origin ${response.status()}: ${url.pathname}`);
    }
  });
  return failures;
}

async function expectPublicRoute(page: Page, path: string): Promise<void> {
  const failures = collectRuntimeFailures(page);
  // The public smoke suite validates Landing itself. Bypass the optional
  // first-session invitation so the route loop does not turn this regression
  // suite into an Intro test.
  const target = path === "/" ? "/?enter=1" : path;
  const response = await page.goto(target, { waitUntil: "domcontentloaded" });
  expect(response?.status(), `${path} response`).toBe(200);
  // Story playback and the landing hub intentionally control document
  // scrolling; the visible h1 below is the content assertion we need here.
  await expect(page.locator("html")).toBeVisible();
  await expect(page.locator("h1").first()).toBeVisible();
  expect(failures, `${path} runtime failures`).toEqual([]);
}

test.describe("public production smoke", () => {
  test("/privacy 轉到法律頁的隱私段落", async ({ page }) => {
    const response = await page.goto("/privacy", { waitUntil: "domcontentloaded" });
    expect(response?.ok()).toBeTruthy();
    await expect(page).toHaveURL(/\/legal#privacy$/);
    const privacy = page.locator("#privacy");
    await expect(privacy).toBeVisible();
    await expect(privacy.getByRole("heading", { name: "資料收集與隱私" })).toBeVisible();
    const footerLink = page.locator("footer").getByRole("link", {
      name: "使用條款、隱私與免責聲明",
    });
    await footerLink.scrollIntoViewIfNeeded();
    await expect(footerLink).toHaveAttribute("href", "/privacy");
  });

  test("public routes render without app errors or same-origin failed resources", async ({ page }) => {
    for (const path of PUBLIC_ROUTES) {
      await expectPublicRoute(page, path);
    }
  });

  test("404 route returns the branded not-found page", async ({ page }) => {
    const failures = collectRuntimeFailures(page);
    const response = await page.goto("/story/not-real-slug", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(404);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("h1")).toContainText("還沒有故事");
    expect(failures.filter((failure) => !failure.includes("/story/not-real-slug"))).toEqual([]);
  });
});

test.describe("public production smoke · mobile emulation", () => {
  test.use({
    viewport: { width: 412, height: 915 },
    userAgent:
      "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
  });

  test("mobile public navigation and story playback entry render", async ({ page }) => {
    await expectPublicRoute(page, "/");
    await page.getByRole("link", { name: "車車遊樂園的故事" }).click();
    await expect(page).toHaveURL(/\/stories/);
    await expect(page.getByRole("heading", { name: "找故事" })).toBeVisible();
  });
});

test.describe("英文版 /en", () => {
  test("播放頁的關閉鈕點得到，回到英文單集頁", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/story/ep-4/play");
    await page.getByRole("button", { name: "Play", exact: true }).waitFor();
    // 不用 force：關閉鈕要是被導覽列或別的圖層蓋住，這裡會失敗。
    await page.getByRole("link", { name: "Close", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/story\/ep-4$/);
  });

  test("選了篩選仍留在 /en/stories，網址帶得走", async ({ page }) => {
    await page.goto("/en/stories");
    const cards = page.locator('main a[href^="/en/story/"]');
    await page.getByRole("button", { name: /^Theme:/ }).click();
    await page.getByRole("option").nth(1).click();
    await expect(page).toHaveURL(/\/en\/stories\?.+/);
    await expect(cards.first()).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/\/en\/stories\?.+/);
    await expect(page.getByRole("button", { name: /^Theme:/ })).not.toContainText("All themes");
  });

  test("站內連結都留在 /en，只有中文切換、條款與中文逐字稿會離開", async ({ page }) => {
    const queue = ["/en"];
    const seen = new Set(queue);
    for (const path of queue) {
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status(), path).toBe(200);
      const links = await page.locator("a[href]").evaluateAll((nodes) =>
        nodes.map((node) => ({
          href: node.getAttribute("href")!,
          hreflang: node.getAttribute("hreflang"),
        })),
      );
      const internal = links.filter(({ href }) => href.startsWith("/"));
      const leaving = internal.filter(
        ({ href, hreflang }) =>
          !/^\/en(?:[/?#]|$)/.test(href) && hreflang !== "zh-Hant" && href !== "/privacy",
      );
      expect(leaving, path).toEqual([]);
      for (const { href } of internal) {
        const next = href.split(/[?#]/)[0]!;
        if (/^\/en(?:\/|$)/.test(next) && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect([...seen]).toEqual(
      expect.arrayContaining(["/en/stories", "/en/characters", "/en/about", "/en/story/ep-4"]),
    );
  });

  test("收藏了英文版沒有的集數，英文列表不會出現它", async ({ page }) => {
    await page.addInitScript(
      ({ key }) => localStorage.setItem(key, JSON.stringify({ favorites: ["ep-999", "ep-4"] })),
      { key: PROGRESS_STORAGE_KEY },
    );
    await page.goto("/en/stories");
    // 收藏的 ep-4 認得出來，才代表收藏真的有讀進來。
    await expect(page.locator("main").getByRole("heading", { name: "Your favorites" })).toBeVisible();
    await expect(page.locator('a[href*="ep-999"]')).toHaveCount(0);
  });

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 664 },
    { width: 1280, height: 800 },
  ]) {
    test(`首頁點 Everyday Habits，直接看到選單與第一個故事 ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/en");
      await page.getByRole("link", { name: "Everyday Habits" }).first().click();
      const theme = page.getByRole("button", { name: /^Theme:/ });
      await expect(theme).toContainText("Everyday Habits");
      await expect(page.locator('main[data-brand-fonts="ready"]')).toHaveCount(1, { timeout: 15_000 });
      await expect(theme).toBeInViewport({ ratio: 1 });
      await expect(page.locator('main [data-story-list="catalog"] > li a').first()).toBeInViewport({ ratio: 1 });
    });
  }

  test("矮手機的單集頁，第一屏看得到整顆播放鍵", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    // 英文標題加副標最長的幾集。
    for (const slug of LONGEST_ENGLISH_HEADINGS) {
      await page.goto(`/en/story/${slug}`);
      await expect(page.locator('main[data-brand-fonts="ready"]')).toHaveCount(1, { timeout: 15_000 });
      await expect(page.locator(`main a[href="/en/story/${slug}/play"]`)).toBeInViewport({ ratio: 1 });
    }
  });

  test("按 Listen in Mandarin 就開始播，播放器是英文", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto("/en/story/ep-15");
    await page.locator('main a[href="/en/story/ep-15/play"]').click();
    await expect(page).toHaveURL(/\/en\/story\/ep-15\/play$/);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible({ timeout: 15_000 });
  });

  for (const width of [320, 390, 480, 980]) {
    test(`${width} 寬：頂欄不重疊、觸控至少 44px、不橫向捲動、首頁說明最多兩行`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/en");
      const note = page.getByText("Stories in Mandarin, guides in English.").first();
      await expect(note).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const items = await page
        .locator("header a:visible, header button:visible")
        .evaluateAll((nodes) =>
          nodes
            .map((node) => node.getBoundingClientRect())
            .map(({ left, right, height }) => ({ left, right, height }))
            .sort((a, b) => a.left - b.left),
        );
      // 手機：品牌、Stories、Characters、選單；768 起多 About 與中英切換。
      expect(items.length).toBe(width >= 768 ? 6 : 4);
      items.forEach((item, index) => {
        expect(item.height).toBeGreaterThanOrEqual(44);
        expect(item.right).toBeLessThanOrEqual(width);
        if (index > 0) expect(item.left).toBeGreaterThanOrEqual(items[index - 1]!.right);
      });
      const lines = await note.evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
      });
      expect(lines).toBeLessThanOrEqual(2);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
