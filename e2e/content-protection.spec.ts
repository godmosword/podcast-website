import { expect, test, type Locator } from "@playwright/test";

test.use({ trace: "off", screenshot: "off", video: "off" });

async function allowed(locator: Locator, type: string) {
  return locator.evaluate((element, name) =>
    element.dispatchEvent(new Event(name, { bubbles: true, cancelable: true })), type);
}

test("原創圖文限制原生操作，仍能分享連結和閱讀逐字稿", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => { document.body.dataset.shared = text; } },
    });
  });
  await page.goto("/story/ep-1");
  const image = page.locator("article img[data-protected]").first();
  await expect(image).toHaveAttribute("draggable", "false");
  await expect.poll(() => allowed(image, "contextmenu")).toBe(false);
  expect(await allowed(image, "dragstart")).toBe(false);
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  expect(decodeURIComponent(await image.getAttribute("src") ?? "")).toContain("/stories/ep-1/marked/");
  const text = page.locator("p[data-protected]").last();
  await expect(text).toHaveCSS("user-select", "none");
  expect(await allowed(text, "copy")).toBe(false);
  expect(await allowed(text, "cut")).toBe(false);
  expect(await allowed(text, "contextmenu")).toBe(true);
  await page.evaluate(() => document.getSelection()!.selectAllChildren(document.querySelector("article")!));
  expect(await allowed(page.locator("body"), "copy")).toBe(false);
  await page.evaluate(() => document.getSelection()!.removeAllRanges());
  const link = page.locator('a[href="/legal#permission"]').first();
  await expect(link).toBeVisible();
  expect(await allowed(link, "contextmenu")).toBe(true);
  expect(await allowed(link, "copy")).toBe(true);
  await page.getByRole("button", { name: "複製連結" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared", /\/story\/ep-1$/);
  await expect(page.locator('a[href="/story/ep-1/transcript.vtt"]')).toHaveCount(1);
  expect((await page.request.get("/story/ep-1/transcript.vtt")).status()).toBe(200);
});

test("角色和大封面使用展示圖，首頁主圖與故事縮圖只限操作", async ({ page }) => {
  for (const [path, selector, marked] of [
    ["/", "#segment-stories picture img", false],
    ["/characters", "article img", true],
    ["/stories", 'a[href^="/story/"] img[data-protected]', true],
    ["/stories", 'a[href^="/story/"] img[data-protected]:not([src*="marked"])', false],
  ] as const) {
    await page.goto(path);
    const image = page.locator(selector).first();
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    expect(await image.evaluate((el: HTMLImageElement) => decodeURIComponent(el.currentSrc).includes("/marked/"))).toBe(marked);
    await expect.poll(() => allowed(image, "contextmenu")).toBe(false);
  }
});

test("故事卡縮圖上按右鍵，出現的是連結選單而不是圖片選單", async ({ page }) => {
  await page.goto("/stories");
  const image = page.locator('a[href^="/story/"] img[data-protected]:not([src*="marked"])').first();
  await image.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    document.addEventListener("contextmenu", (event) => {
      const target = event.target as Element;
      document.body.dataset.menu = [target.tagName !== "IMG", Boolean(target.closest("a")), !event.defaultPrevented].join();
    });
  });
  await image.click({ button: "right", force: true });
  await expect(page.locator("body")).toHaveAttribute("data-menu", "true,true,true");
});

test("播放器可翻頁並顯示受保護的字幕", async ({ page }) => {
  await page.goto("/story/ep-1/play");
  await page.getByRole("button", { name: "播放", exact: true }).click();
  await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "下一張插圖" }).click();
  await expect(page.locator('picture img[src*="/marked/02.jpg"]').first()).toBeAttached();
  const cue = page.locator('[data-protected="text"]').first();
  await expect(cue).toBeVisible({ timeout: 15000 });
  // 換句時字幕元素會整個換掉，剛好碰上就再試一次。
  await expect.poll(() => allowed(cue, "copy")).toBe(false);
});

test("留言輸入仍可選取、複製及剪下", async ({ page }) => {
  await page.goto("/feedback");
  const field = page.locator("textarea").first();
  await field.fill("測試");
  await field.selectText();
  for (const event of ["copy", "cut", "contextmenu"]) expect(await allowed(field, event)).toBe(true);
});
