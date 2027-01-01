import { expect, type Page, test } from "@playwright/test";
import { bringCardIntoView, cardState, expectBackAtCard, storyLink } from "./story-return";

/**
 * 從列表點進單集，再按「回故事屋」：篩選、那張卡的位置與焦點都要在。
 * 全部用真的點擊走，不用 page.goto 代替操作（goto 是整頁重載，測不到站內返回）。
 */
test.use({ viewport: { width: 390, height: 664 }, serviceWorkers: "block" });

const backLink = (page: Page) => page.getByRole("link", { name: "回故事屋" });
const topic = (page: Page) => page.getByRole("button", { name: "選擇主題" });
const vehicle = (page: Page) => page.getByRole("button", { name: "選擇車車" });
const catalog = (page: Page) => page.locator('main [data-story-list="catalog"] > li');

async function openStory(page: Page, slug: string) {
  await storyLink(page, slug).click();
  await expect(page).toHaveURL(new RegExp(`/story/${slug}$`));
}

async function choose(page: Page, trigger: ReturnType<typeof topic>, name: string) {
  await trigger.click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("組合條件：返回後兩個選單與搜尋詞都在，改一項時其他不變，清除後不復活", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣&q=故事");
  await expect(topic(page)).toContainText("生活好習慣");
  const count = await catalog(page).count();
  expect(count).toBeGreaterThan(1);
  await bringCardIntoView(page, "ep-9");
  await openStory(page, "ep-9");
  await backLink(page).click();

  await expect(page).toHaveURL(/tag=.*q=/);
  await expect(topic(page)).toContainText("生活好習慣");
  await expect(page.getByText("搜尋「故事」")).toBeAttached();
  await expect(catalog(page)).toHaveCount(count);
  await expectBackAtCard(page, "ep-9");

  await choose(page, topic(page), "成長勇氣");
  await expect(page).toHaveURL(/q=/);
  await expect(page.getByText("搜尋「故事」")).toBeAttached();

  await page.getByRole("button", { name: "清除篩選" }).first().click();
  await expect(page).toHaveURL(/\/stories$/);
  await bringCardIntoView(page, "ep-9");
  await openStory(page, "ep-9");
  await backLink(page).click();
  await expect(page).toHaveURL(/\/stories$/);
  await expect(topic(page)).toContainText("主題");
  await expect(topic(page)).not.toContainText("生活好習慣");
});

test("車車篩選：從選單選、進單集再返回", async ({ page }) => {
  await page.goto("/stories");
  await choose(page, vehicle(page), "救護車");
  await expect(page).toHaveURL(/vehicle=/);
  const slug = (await catalog(page).last().locator("a").getAttribute("href"))!.split("/").pop()!;
  await bringCardIntoView(page, slug);
  await openStory(page, slug);
  await backLink(page).click();
  await expect(vehicle(page)).toContainText("救護車");
  await expectBackAtCard(page, slug);
});

test("沒有篩選的長列表、有收藏：回到目錄那張，不是收藏裡的同一集", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("chechecar-favorites", JSON.stringify(["ep-5", "ep-9"]));
  });
  await page.goto("/stories");
  await expect(storyLink(page, "ep-9", "favorites")).toBeAttached();
  await bringCardIntoView(page, "ep-9", "catalog");
  await openStory(page, "ep-9");
  await backLink(page).click();
  await expectBackAtCard(page, "ep-9", "catalog");

  await bringCardIntoView(page, "ep-9", "favorites");
  await storyLink(page, "ep-9", "favorites").click();
  await expect(page).toHaveURL(/\/story\/ep-9$/);
  await backLink(page).click();
  await expectBackAtCard(page, "ep-9", "favorites");
});

test("鍵盤進出：焦點回到原卡，接著按 Tab 到下一張", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  await bringCardIntoView(page, "ep-15");
  await storyLink(page, "ep-15").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/story\/ep-15$/);
  await backLink(page).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tag=/);
  await expect(storyLink(page, "ep-15")).toBeFocused();
  await expect(storyLink(page, "ep-15")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await expect(storyLink(page, "ep-9")).toBeFocused();
});

test("繪本故事：返回時留在繪本列表", async ({ page }) => {
  await page.goto("/picture-books");
  const slug = (await catalog(page).last().locator("a").getAttribute("href"))!.split("/").pop()!;
  await bringCardIntoView(page, slug);
  await openStory(page, slug);
  await backLink(page).click();
  await expect(page).toHaveURL(/\/picture-books$/);
  await expectBackAtCard(page, slug);
});

test("最新一集的大卡：返回時篩選還在，停在那張大卡", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  const latest = page.locator('main a[href*="/story/"]').filter({ hasText: "立即看故事" });
  await latest.click();
  await expect(page).toHaveURL(/\/story\/ep-\d+$/);
  await backLink(page).click();
  await expect(topic(page)).toContainText("生活好習慣");
  await expect(latest).toBeFocused();
  await expect(latest).toBeInViewport({ ratio: 0.9 });
});

test("看相關故事再返回：仍回到原本那一排", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  await bringCardIntoView(page, "ep-15");
  await openStory(page, "ep-15");
  await page.locator('main a[href="/story/ep-35"]').first().click();
  await expect(page).toHaveURL(/\/story\/ep-35$/);
  await backLink(page).click();
  await expect(topic(page)).toContainText("生活好習慣");
  await expectBackAtCard(page, "ep-15");
});

test("英文列表：返回時留在英文列表", async ({ page }) => {
  await page.goto("/en/stories");
  // 官網分支的英文集數比 main 少，點最後一張，不寫死第幾張。
  const href = (await catalog(page).last().locator("a").getAttribute("href"))!;
  const slug = href.split("/").pop()!;
  await bringCardIntoView(page, slug, "catalog", "/en");
  await storyLink(page, slug, "catalog", "/en").click();
  await expect(page).toHaveURL(new RegExp(`/en/story/${slug}$`));
  await page.locator('main > a[href^="/en/stories"]').click();
  await expect(page).toHaveURL(/\/en\/stories$/);
  await expectBackAtCard(page, slug, "catalog", "/en");
});

test("直接開單集、重新整理後：回同語系的完整列表，從最上面開始", async ({ page }) => {
  await page.goto("/story/ep-15");
  await backLink(page).click();
  await expect(page).toHaveURL(/\/stories$/);
  await expect(page.getByRole("heading", { name: "全部故事" })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(10);

  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  await openStory(page, "ep-15");
  await page.reload();
  await expect(backLink(page)).toHaveAttribute("href", "/stories");
});

test("中途去了別的地方，再從別處進單集：不套用先前的篩選", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  await openStory(page, "ep-15");
  await expect(backLink(page)).toHaveAttribute("href", /tag=/);
  await page.getByRole("link", { name: "關於我們" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/story\/ep-15$/);
  await expect(backLink(page)).toHaveAttribute("href", "/stories");
});

test("瀏覽器上一頁、下一頁照舊，也不會卡在返回迴圈", async ({ page }) => {
  await page.goto("/stories?tag=生活好習慣");
  await expect(topic(page)).toContainText("生活好習慣");
  await bringCardIntoView(page, "ep-15");
  await openStory(page, "ep-15");
  await page.goBack();
  await expect(topic(page)).toContainText("生活好習慣");
  await expect.poll(async () => (await cardState(page, "ep-15"))?.fullyVisible).toBe(true);
  await page.goForward();
  await expect(page).toHaveURL(/\/story\/ep-15$/);

  await page.goBack();
  await openStory(page, "ep-15");
  await backLink(page).click();
  await expect(page).toHaveURL(/\/stories\?tag=/);
  await page.goBack();
  await expect(page).toHaveURL(/\/story\/ep-15$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/stories\?tag=/);
});
