import { test, expect } from "@playwright/test";
import { allVehicles, storiesByNewest } from "../data/content";
import { EPISODE_THEMES, STORY_FINDER_THEMES } from "../data/episode-themes";
import { storiesCatalogSummary } from "../lib/stories-geo";
import { pictureBookStories } from "../lib/picture-books";
import { representativeParentStories } from "../lib/for-parents";
import { PROGRESS_STORAGE_KEY } from "../lib/progress-store";
import sharp from "sharp";
import { skipIntroOverlay } from "./intro-gate";
import { expectHitTestable, expectNoOverlap } from "./overlay-geometry";
import { dismissCandyIntro } from "./candy-helpers";
import { pinTheme } from "./visual-helpers";
import { pinClassicSushiDay } from "./helpers/dino-sushi";

test.describe.configure({ mode: "serial" });

// ADR-0004：首次進 `/` 會被 3D 開場覆蓋層蓋住。這支規格測的是 Landing 本身，
// 所以先表明這個分頁看過開場了，否則量到的是覆蓋層。
test.beforeEach(async ({ page }) => {
  await skipIntroOverlay(page);
});


test("Landing Hub 全螢幕分段與導覽", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("[data-landing-root]")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("車車遊樂園：親子故事與手作");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /carcarplayground\.com\/?$/,
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    /carcarplayground\.com\/?$/,
  );
  // 品牌在 sticky 頂欄；漢堡**所有寬度都在**；兒童三入口改在左下 dock／抽屜
  await expect(
    page.getByRole("link", { name: "車車遊樂園", exact: true }),
  ).toBeVisible();
  // 1280 標題列無「主要分區」；header 直接列不含兒童三入口（抽屜內仍有）
  await expect(page.getByRole("navigation", { name: "主要分區" })).toHaveCount(0);
  const headerTopRow = page.locator("header > div").first();
  for (const href of ["/stories", "/games", "/adventures"] as const) {
    const directCount = await headerTopRow.locator(`a[href="${href}"]`).evaluateAll(
      (anchors) => {
        const panel = document.querySelector('header nav[aria-label="網站選單"]');
        return anchors.filter((a) => !panel?.contains(a)).length;
      },
    );
    expect(directCount).toBe(0);
  }

  // 頂欄常駐列：品牌＋常用組（首頁／頻道／社群／留言）＋最右漢堡
  await expect(page.getByRole("button", { name: "頻道" })).toBeVisible();
  await expect(page.getByRole("button", { name: "社群" })).toBeVisible();
  await expect(page.getByRole("button", { name: "訂閱" })).toHaveCount(0);
  const homeAction = page.getByRole("group", { name: "常用" }).locator('a[href="/"]');
  await expect(homeAction).toHaveCount(1);
  await expect(homeAction).toBeVisible();
  const topFeedback = page.getByRole("link", { name: "留言" });
  await expect(topFeedback).toBeVisible();
  await expect(topFeedback).toHaveAttribute("href", "/feedback");

  const menuBtn = page.getByRole("button", { name: "選單", exact: true });
  await expect(menuBtn).toBeVisible();
  await expect(menuBtn).not.toContainText("選單");
  const feedbackBox = await topFeedback.boundingBox();
  const menuBox = await menuBtn.boundingBox();
  expect(menuBox!.x).toBeGreaterThan(feedbackBox!.x);

  await menuBtn.click();
  const desktopDrawer = page.getByRole("navigation", { name: "網站選單" });
  await expect(desktopDrawer.getByRole("link", { name: "親子進度" })).toHaveCount(0);
  await expect(desktopDrawer.getByRole("link", { name: "親子指南" })).toHaveCount(0);
  await expect(desktopDrawer.getByRole("link", { name: "親子景點" })).toBeVisible();
  await expect(desktopDrawer.getByRole("link", { name: "首頁" })).toHaveCount(0);
  await expect(desktopDrawer.getByText("給爸媽")).toBeVisible();
  await expect(desktopDrawer.getByRole("link", { name: "留言" })).toHaveCount(0);
  const capsuleBox = await page.locator("header > div").first().boundingBox();
  const panelBox = await desktopDrawer.boundingBox();
  expect(panelBox!.x).toBeGreaterThan(capsuleBox!.x);
  expect(panelBox!.width).toBeLessThan(capsuleBox!.width);
  expect(panelBox!.width).toBeLessThanOrEqual(380);
  const capsuleRight = capsuleBox!.x + capsuleBox!.width;
  const panelRight = panelBox!.x + panelBox!.width;
  expect(panelRight).toBeLessThanOrEqual(capsuleRight + 1);
  expect(capsuleRight - panelRight).toBeLessThanOrEqual(20);

  // 面板必須真的可點（landing 桌面 .bar 為 pointer-events: none）
  await desktopDrawer.getByRole("link", { name: "親子景點" }).click();
  await expect(page).toHaveURL(/\/for-parents\/play-map$/);
  await page.goto("/");
  // 首段標題與 GEO 導言都維持 clip，不得再被 #segment-stories 解除隱藏
  const storiesHeading = page.getByRole("heading", {
    name: /車車與\s?遊樂園的故事/,
  });
  await expect(storiesHeading).toBeAttached();
  const headingBox = await storiesHeading.boundingBox();
  expect(headingBox, "段標題應在 DOM").toBeTruthy();
  expect(headingBox!.width).toBeLessThanOrEqual(2);
  expect(headingBox!.height).toBeLessThanOrEqual(2);
  const siteIntro = page.locator("#segment-stories p.sr-only");
  await expect(siteIntro).toContainText("Bonbon 與馬米");
  const introBox = await siteIntro.boundingBox();
  expect(introBox, "GEO 導言應在 DOM").toBeTruthy();
  expect(introBox!.width).toBeLessThanOrEqual(2);
  expect(introBox!.height).toBeLessThanOrEqual(2);
  await expect(page.getByRole("link", { name: "車車遊樂園的故事" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "車車遊樂園的故事" }),
  ).toHaveAttribute("href", "/stories");
  await expect(page.getByRole("link", { name: "看小紅開進遊樂園" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /聽最新一集/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /數綿羊/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /捏黏土/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /陪孩子建立好習慣/ })).toBeAttached();
  await expect(page.getByRole("heading", { name: "聽聽看繪本" })).toBeAttached();
  const moreSkip = page
    .locator("#segment-stories")
    .getByRole("link", { name: "捲動到下一個專區" });
  await expect(moreSkip).toBeVisible();
  await expect(
    page.locator("#segment-stories [data-landing-more-hint]"),
  ).toBeVisible();
  await expectHitTestable(page, moreSkip, "桌面往下捲動");
});

test("Landing 滑鼠往下滾用與圓鈕相同的換段", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const root = page.locator("[data-landing-scroll]");
  await expect(root).toBeVisible();
  const prevented = await root.evaluate((el) => {
    const ev = new WheelEvent("wheel", {
      deltaY: 120,
      deltaMode: 0,
      bubbles: true,
      cancelable: true,
    });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(prevented, "滾輪應攔截並改走程式換段").toBe(true);
  await expect
    .poll(
      async () =>
        (await page.locator("#segment-health").boundingBox())?.y ?? Infinity,
      { timeout: 5_000 },
    )
    .toBeLessThan(200);
});

test("夜間桌面開抽屜：微暗只套膠囊，外層 .bar 不因開闔改變（不得出現全寬色帶）", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // 直接寫 data-theme 會被 ThemeProvider 的 effect 覆寫回持久化值；
  // 改在 navigation 前種下偏好，讓 ThemeProvider mount 時就是 night。
  await page.addInitScript(
    ({ storageKey }: { storageKey: string }) => {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ preferences: { theme: "night" } }),
      );
    },
    { storageKey: PROGRESS_STORAGE_KEY },
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");

  const bar = page.locator("header").first();
  const capsule = page.locator("header > div").first();
  const bg = (loc: typeof bar) =>
    loc.evaluate((el) => getComputedStyle(el).backgroundColor);

  const barClosed = await bg(bar);
  const capsuleClosed = await bg(capsule);

  await page.getByRole("button", { name: "選單", exact: true }).click();

  // 外層必須不隨開闔改變——否則膠囊外會多出一條橫貫視窗的色帶。
  // （註：landing 桌面的 .bar 本來就不是透明的，見 SiteNavBar.module.css 的
  //  `html:has([data-landing-root]) .bar` 規則；此處鎖的是「開闔不得改變它」。）
  expect(await bg(bar)).toBe(barClosed);

  // 微暗確實套在膠囊本體上（背景走 transition，需輪詢等它到位）
  await expect.poll(() => bg(capsule)).not.toBe(capsuleClosed);

  await page.getByRole("button", { name: "選單", exact: true, expanded: true }).click();
  await expect.poll(() => bg(capsule)).toBe(capsuleClosed);
});

test("Landing Hub 在手機尺寸維持四段可見", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // 行動版漢堡選單；主題分類與桌面一致不進導覽（頁面仍可直達 /topic）
  await expect(page.getByRole("button", { name: "選單", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "首頁" })).toBeVisible();
  await expect(page.getByRole("button", { name: "頻道" })).toBeVisible();
  await expect(page.getByRole("button", { name: "社群" })).toBeVisible();
  await expect(page.getByRole("button", { name: "訂閱" })).toHaveCount(0);
  const mobileFeedback = page.getByRole("link", { name: "留言" });
  await expect(mobileFeedback).toBeVisible();
  await expect(mobileFeedback).toHaveAttribute("href", "/feedback");
  // 行動版無「主要分區」膠囊；全部分區都走抽屜
  await expect(page.getByRole("navigation", { name: "主要分區" })).toHaveCount(0);
  // 頂欄不得橫向溢出（允許 1px 捲動誤差）；980／1024 同契約
  for (const width of [390, 980, 1024] as const) {
    await page.setViewportSize({ width, height: 844 });
    const headerOverflow = await page.locator("header > div").first().evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(
      headerOverflow.scrollWidth,
      `${width}px 頂欄不得橫向溢出`,
    ).toBeLessThanOrEqual(headerOverflow.clientWidth + 1);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "選單", exact: true }).click();
  const drawerNav = page.getByRole("navigation", { name: "網站選單" });
  await expect(drawerNav.getByRole("button", { name: "搜尋" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "主題分類" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "角色圖鑑" })).toBeVisible();
  await expect(drawerNav.getByRole("link", { name: "遊樂園" })).toBeVisible();
  await expect(drawerNav.getByRole("link", { name: "繪本塗塗鴉" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "親子指南" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "親子進度" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "育兒文章" })).toBeVisible();
  await expect(drawerNav.getByRole("link", { name: "國外旅遊" })).toHaveAttribute(
    "href",
    "/for-parents/overseas-travel",
  );
  const drawerPlayMap = drawerNav.getByRole("link", { name: "親子景點" });
  await expect(drawerPlayMap).toBeVisible();
  await expect(drawerPlayMap).toHaveAttribute("href", /\/for-parents\/play-map/);
  const drawerAbout = drawerNav.getByRole("link", { name: "關於我們" });
  await expect(drawerAbout).toBeVisible();
  await expect(drawerAbout).toHaveAttribute("href", "/about");
  await expect(drawerNav.getByRole("link", { name: "聯絡我們" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "首頁" })).toHaveCount(0);
  await expect(drawerNav.getByRole("link", { name: "留言" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /車車與\s?遊樂園的故事/ })).toBeAttached();
  await expect(page.getByRole("heading", { name: /陪孩子建立好習慣/ })).toBeAttached();
  await expect(page.getByRole("heading", { name: "聽聽看繪本" })).toBeAttached();
});

async function expectStoriesFromLanding(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "車車遊樂園的故事" }).click();
  await expect(page).toHaveURL(/\/stories/);
  await expect(page.getByRole("heading", { name: "找故事" })).toBeVisible();
}

test("繪本故事連到列表且阿尼排第一", async ({ page }) => {
  const books = pictureBookStories();
  expect(books[0]?.slug).toBe("ep-20");
  expect(books.length).toBeGreaterThan(1);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const link = page
    .locator("#segment-picture-books")
    .getByRole("link", { name: "看繪本故事" });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "/picture-books");
  await expect(
    page.locator("#segment-picture-books").getByText("一邊聽、一邊看圖"),
  ).toHaveCount(0);

  await link.click();
  await expect(page).toHaveURL(/\/picture-books$/);
  await expect(page.getByRole("heading", { name: "繪本故事", level: 1 })).toBeVisible();

  const finder = page.getByRole("region", { name: "找故事" });
  await expect(finder.getByText(`${books.length} 則故事`, { exact: true })).toBeVisible();
  const cards = finder.locator('a[href^="/story/"]');
  await expect(cards).toHaveCount(books.length);
  expect(await cards.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")))).toEqual(
    books.map((story) => `/story/${story.slug}`),
  );
});

test("Landing 三段 CTA href", async ({ page }) => {
  await page.goto("/");
  const expected = [
    { label: "車車遊樂園的故事", href: "/stories" },
    { label: "好習慣故事", href: "/stories?tag=生活好習慣" },
    { label: "看繪本故事", href: "/picture-books" },
  ] as const;
  await expect(page.getByRole("link", { name: "數綿羊123．睡前故事" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /捏黏土/ })).toHaveCount(0);
  for (const { label, href } of expected) {
    const link = page.getByRole("link", { name: label }).first();
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }
});

test("好習慣故事連到全部生活好習慣（390）", async ({ page }) => {
  const habitEpisodes = EPISODE_THEMES.filter((row) => row.theme === "生活好習慣");
  expect(habitEpisodes.length).toBeGreaterThan(0);
  const expectedHrefs = [...habitEpisodes]
    .sort((a, b) => b.ep - a.ep)
    .map((row) => `/story/${row.slug}`);
  const other = EPISODE_THEMES.find((row) => row.theme !== "生活好習慣");
  expect(other, "要有一集不是生活好習慣，才能確認清單有篩過").toBeTruthy();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const link = page.locator("#segment-health").getByRole("link", { name: "好習慣故事" });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  const target = new URL(href ?? "", "http://127.0.0.1");
  expect(target.pathname).toBe("/stories");
  expect(target.searchParams.get("tag")).toBe("生活好習慣");

  await link.click();
  await expect
    .poll(() => {
      const url = new URL(page.url());
      return url.pathname === "/stories" && url.searchParams.get("tag") === "生活好習慣";
    })
    .toBe(true);

  await expect(page.getByRole("button", { name: "選擇主題" })).toContainText("生活好習慣");
  const finder = page.getByRole("region", { name: "找故事" });
  await expect(finder.getByText(`${habitEpisodes.length} 則故事`, { exact: true })).toBeVisible();
  const cards = finder.locator('a[href^="/story/"]');
  await expect(cards).toHaveCount(expectedHrefs.length);
  expect(await cards.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")))).toEqual(
    expectedHrefs,
  );
  for (const row of habitEpisodes) {
    await expect(finder.getByRole("heading", { name: row.title, exact: true })).toBeVisible();
  }
  await expect(finder.getByRole("heading", { name: other!.title, exact: true })).toHaveCount(0);
});

test("Landing 分區 CTA 進全部故事（390）", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expectStoriesFromLanding(page);
});

test("Landing 分區 CTA 進全部故事（桌面）", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectStoriesFromLanding(page);
});

test("全部故事頁第一屏是最新一集，品牌大圖在列表之後、延後載入", async ({ page }) => {
  const description = storiesCatalogSummary(
    storiesByNewest(),
    STORY_FINDER_THEMES.length,
    allVehicles().length,
  );

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/stories");
    const main = page.locator("main");
    const watch = main.getByText("立即看故事", { exact: true });
    const filter = main.getByRole("heading", { name: "找故事" });
    const topicLink = main.getByRole("link", { name: "依主題找故事" });
    const parentLink = main.getByRole("link", { name: "給家長的共聽指南" });
    const brand = main.getByRole("img", { name: /日間遊樂園的黏土車車/ });
    const footer = page.locator("footer").last();

    await expect(page).toHaveTitle("全部故事 · 車車遊樂園");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "全部故事 · 車車遊樂園",
    );
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      "content",
      "全部故事 · 車車遊樂園",
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      "content",
      description,
    );
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
      "content",
      description,
    );
    await expect(main.getByRole("heading", { level: 1, name: "全部故事" })).toBeVisible();
    // 品牌大圖另有「車車遊樂園」sr-only，這裡只鎖目錄導言這一則。
    const lede = main.locator("p.sr-only").filter({ hasText: "繁體中文" });
    await expect(lede).toHaveCount(1);
    await expect(lede).toHaveText(description);
    const ledeBox = (await lede.boundingBox())!;
    expect(ledeBox.width, `${viewport.width} sr-only`).toBeLessThanOrEqual(2);
    expect(ledeBox.height, `${viewport.width} sr-only`).toBeLessThanOrEqual(2);

    await expect(topicLink).toHaveAttribute("href", "/topic");
    await expect(parentLink).toHaveAttribute("href", "/about#parent-faq-heading");
    const topicBox = (await topicLink.boundingBox())!;
    const parentBox = (await parentLink.boundingBox())!;
    for (const box of [topicBox, parentBox]) {
      expect(box.width, `${viewport.width}`).toBeGreaterThanOrEqual(48);
      expect(box.height, `${viewport.width}`).toBeGreaterThanOrEqual(48);
    }
    const sameRow = Math.abs(topicBox.y - parentBox.y) < 4;
    const linkGap = sameRow
      ? parentBox.x - (topicBox.x + topicBox.width)
      : parentBox.y - (topicBox.y + topicBox.height);
    expect(linkGap, `${viewport.width} 連結間距`).toBeGreaterThanOrEqual(8);

    // 「立即看故事」在第一屏，不用先捲過品牌大圖
    const watchBox = (await watch.boundingBox())!;
    expect(watchBox.y + watchBox.height, `${viewport.width}`).toBeLessThanOrEqual(viewport.height);

    // 畫面上的實際順序：最新一集 → 找故事 → 兩條入口 → 品牌大圖 → 頁尾
    const tops = await Promise.all(
      [watch, filter, topicLink, parentLink, brand, footer].map(
        async (l) => (await l.boundingBox())!.y + (await page.evaluate(() => window.scrollY)),
      ),
    );
    expect([...tops].sort((a, b) => a - b), `${viewport.width}`).toEqual(tops);

    // 同一頁只有一張優先下載的大圖：品牌大圖不搶
    await expect(brand).toHaveAttribute("loading", "lazy");
    await expect(brand).not.toHaveAttribute("fetchpriority", "high");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/stories");
  await page.getByRole("link", { name: "依主題找故事" }).click();
  await expect(page).toHaveURL(/\/topic$/);
  await page.goto("/stories");
  await page.getByRole("link", { name: "給家長的共聽指南" }).click();
  await expect(page).toHaveURL(/\/about#parent-faq-heading$/);
  await expect(page.locator("#parent-faq-heading")).toBeVisible();
});

test("全部故事頁 → 詳情 → 播放頁 smoke", async ({ page }) => {
  await page.goto("/stories");
  await expect(page.getByRole("heading", { name: "找故事" })).toBeVisible();
  await expect(page.locator("footer").getByRole("link", { name: "去遊樂園玩" })).toHaveCount(0);
  await expect(page.locator("footer").getByText("無廣告")).toHaveCount(0);

  const firstStory = page.locator('main a[href^="/story/"]').first();
  await expect(firstStory).toBeVisible();
  const firstStoryHref = await firstStory.getAttribute("href");
  expect(firstStoryHref).toMatch(/^\/story\//);
  await page.goto(firstStoryHref!);

  await expect(page.getByRole("link", { name: /開始看故事/ })).toBeVisible();
  const playHref = await page
    .getByRole("link", { name: /開始看故事/ })
    .getAttribute("href");
  expect(playHref).toBeTruthy();
  await page.goto(playHref!);

  await expect(
    page.getByRole("button", { name: "播放", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^字幕：/ })).toBeVisible();
});

test("單集出場角色條連到圖鑑", async ({ page }) => {
  await page.goto("/story/ep-3");
  await expect(page.getByRole("heading", { name: "出場角色" })).toBeVisible();
  const cast = page.locator("section[aria-labelledby='characters-heading']");
  const firstCast = cast.getByRole("link").first();
  await expect(firstCast).toBeVisible();
  await expect(firstCast).toHaveAttribute("href", /\/characters#/);
});

test("單集介紹卡與播放鈕同左緣", async ({ page }) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/story/ep-3");
    const play = await page.getByRole("link", { name: /開始看故事/ }).boundingBox();
    const intro = await page.getByRole("region", { name: "本集介紹" }).boundingBox();
    expect(play, `${width} 播放鈕`).not.toBeNull();
    expect(intro, `${width} 介紹卡`).not.toBeNull();
    expect(Math.round(intro!.x), `${width} 左緣`).toBe(Math.round(play!.x));
    expect(Math.round(intro!.width), `${width} 寬度`).toBe(Math.round(play!.width));
  }
});

test("375px 單集首屏看得到播放、收藏與分享", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/story/ep-3");

  const targets = [
    page.getByRole("link", { name: /開始看故事/ }),
    page.getByRole("button", { name: /加入最愛|取消收藏/ }),
    page.getByRole("button", { name: /複製連結|已複製連結|請長按複製/ }),
    page.getByRole("link", { name: /LINE 分享|以 LINE 分享/ }),
  ];

  for (const target of targets) {
    await expect(target).toBeVisible();
    const box = await target.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(812);
  }
});

test("沒有場景字幕與角色時不渲染模板大綱", async ({ page }) => {
  // ep-32 已有場景字幕；ep-31 仍沒有 captions，用來守「沒大綱就不渲染」。
  await page.goto("/story/ep-31");
  await expect(page.getByText("故事大綱")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "出場角色" })).toHaveCount(0);
  await expect(page.getByText(/WebVTT/)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "本集介紹" })).toBeVisible();
  await expect(page.getByRole("link", { name: "給爸媽：一起聊聊" })).toHaveCount(0);
  const coListen = page.locator("details#co-listen");
  await expect(coListen).toHaveAttribute("open", "");
  await expect(coListen.locator("summary")).toHaveText("給爸媽：一起聊聊");
  await expect(page.getByText("給爸媽：一起聊聊")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /車車樂園/ })).toBeVisible();
});

test("404 頁面", async ({ page }) => {
  const response = await page.goto("/story/not-real-slug", {
    waitUntil: "networkidle",
  });
  expect(response?.status()).toBe(404);
});

test("遊樂園 v2 入口與遊戲卡片", async ({ page }) => {
  await page.goto("/games");
  await expect(page.getByRole("heading", { name: "車車遊樂園" })).toBeAttached();
  await expect(page.getByRole("heading", { name: "園裡的站" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /車車消消樂.*開始玩/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /方塊轉轉/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /繪本塗塗鴉.*開始玩/ })).toBeVisible();
});

test("關於頁面", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "關於車車遊樂園" })).toBeVisible();
  await expect(page.getByText("嗨嗨，我是馬米")).toBeVisible();
  await expect(page.getByRole("heading", { name: "這是什麼？" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "怎麼使用？" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "用車種找故事" })).toHaveCount(0);
});

test("車車宇宙樂園地圖 smoke", async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.removeItem("cc-universe-tap-hint-shown");
  });
  await page.goto("/adventures");
  await expect(
    page.getByRole("region", { name: "車車宇宙樂園地圖" }),
  ).toBeVisible();
  await expect(page.getByTestId("universe-tap-hint")).toContainText("點一座島");

  await expect(
    page.getByRole("button", { name: /恐龍島/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /恐龍島/ }).click();
  await expect(page.getByTestId("universe-tap-hint")).toHaveCount(0);
  await expect(page).toHaveURL(/\/adventures\/dino$/);
  await expect(page.getByText("還在蓋喔！")).toHaveCount(0);
  await expect(page.locator("[data-hotspot-id]").first()).toBeVisible({
    timeout: 5_000,
  });
  await expect(page.getByRole("button", { name: "來這裡逛逛" })).toBeVisible({
    timeout: 5000,
  });
  await expect(page.getByRole("region", { name: /恐龍島/ })).toHaveCount(0);

  await page
    .getByRole("button", { name: "回樂園（置中車車樂園）" })
    .click();
  await expect
    .poll(() => new URL(page.url()).pathname)
    .toBe("/adventures");

  await expect(
    page.locator('button[data-zone="car-park"]'),
  ).toBeVisible();
  await page.locator('button[data-zone="car-park"]').click();
  await expect(page).toHaveURL(/\/adventures\/car-park$/);
  await expect(page.locator("[data-hotspot-id]").first()).toBeVisible({
    timeout: 5_000,
  });
});

test("節目數據中心 /studio", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.getByRole("heading", { name: "節目數據中心" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "待生圖佇列" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "平台後台捷徑" })).toBeVisible();
  await expect(page.getByRole("link", { name: "開啟後台" }).first()).toBeVisible();
});

test("首頁 Hero 不含節目數據入口", async ({ page }) => {
  await page.goto("/stories");
  const header = page.locator("header");
  await expect(header.getByRole("link", { name: "節目數據" })).toHaveCount(0);
});

test("方塊轉轉路由導回遊樂園", async ({ page }) => {
  const response = await page.goto("/games/block-drop");
  expect(response?.status()).toBeLessThan(400);
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole("link", { name: /方塊轉轉/ })).toHaveCount(0);
});

test("角色圖鑑與關於頁不含內頁 hero", async ({ page, request }) => {
  for (const path of ["/characters", "/about"]) {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    expect(html).not.toContain("hero-home");
  }

  await page.goto("/characters");
  await expect(
    page.getByRole("heading", { level: 1, name: "角色圖鑑" }),
  ).toBeVisible();
  await expect(page.getByText(/\d+ 位角色/)).toBeVisible();

});

test("親子指南舊網址永久轉到關於頁，家長常見問題在那裡", async ({ page, request }) => {
  const response = await request.get("/for-parents", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers()["location"]).toBe("/about");

  await page.goto("/for-parents");
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 2, name: "給家長的常見問題" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "有哪些適合 3–7 歲的中文車車 Podcast？" }),
  ).toBeVisible();

  const starters = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "可以先從哪幾集開始？" }) });
  const starterHrefs = await starters.locator("a").evaluateAll((els) =>
    els.map((el) => el.getAttribute("href")),
  );
  // 前四格是目錄由新到舊的最新四集；後面的手選集跟頁面同一份清單，新集上架不必改這支測試。
  const newestHrefs = storiesByNewest()
    .slice(0, 4)
    .map((story) => `/story/${story.slug}`);
  const expectedHrefs = representativeParentStories().map(
    (story) => `/story/${story.slug}`,
  );
  expect(starterHrefs.slice(0, 4)).toEqual(newestHrefs);
  expect(starterHrefs).toEqual(expectedHrefs);

  const removedDashboard = await request.get("/for-parents/dashboard", { maxRedirects: 0 });
  expect(removedDashboard.status()).toBe(404);

  // 舊的共讀總表錨點落在「如何陪孩子一起聽？」，且不被 sticky 導覽列蓋住
  await page.goto("/for-parents#co-listen");
  await expect(page).toHaveURL(/\/about#co-listen$/);
  const listenHeading = page.getByRole("heading", { level: 3, name: "如何陪孩子一起聽？" });
  await expect(listenHeading).toBeInViewport();
  const navBox = await page.locator("header").first().boundingBox();
  const headingBox = await listenHeading.boundingBox();
  expect(headingBox!.y).toBeGreaterThanOrEqual(navBox!.y + navBox!.height - 1);
});

test("車車消消樂：標題 → 地圖 → 第 1 關棋盤", async ({ page }) => {
  await page.goto("/games/candy-match");
  await expect(page.getByRole("heading", { name: "車車消消樂" })).toBeVisible();
  await page.getByRole("button", { name: /開始冒險/ }).click();
  await expect(page.getByText("遊樂園地圖")).toBeVisible();
  await page.locator('button[data-next="true"]').click();
  await expect(page.getByTestId("candy-match-board")).toBeVisible();
  await expect(page.getByTestId("candy-match-intro")).toBeVisible();
  await expect(page.getByRole("button", { name: "開始！" })).toBeVisible();
  await dismissCandyIntro(page);
  await expect(page.getByRole("progressbar", { name: /收集任意圖案，還差 50 台/ })).toBeVisible();
  // 任務列與道具列存在
  await expect(page.getByRole("button", { name: /泡泡/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /提示/ })).toBeVisible();
});

test("多多壽司屋：照點餐做一盤，多多吃完疊盤", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __dinoSushiSeed?: number }).__dinoSushiSeed = 7;
  });
  await pinClassicSushiDay(page);
  await page.goto("/games/dino-sushi");
  await expect(page.getByRole("heading", { name: "幫多多招待客人！" })).toBeVisible();
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  const label = await page.getByRole("img", { name: /^第 1 單/ }).getAttribute("aria-label");
  const [base, ...toppings] = label!.split("想吃：")[1]!.split("、");
  await page.getByRole("button", { name: `選${base}`, exact: true }).click();
  for (const t of toppings) await page.getByRole("button", { name: `加${t}`, exact: true }).click();
  await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
  await expect(page.getByRole("img", { name: "吃完 1 盤" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^第 2 單/ })).toBeVisible();
});

test.describe("內頁不掛 KidsPlayDock", () => {
  for (const { path, width, height } of [
    { path: "/", width: 1280, height: 800 },
    { path: "/", width: 390, height: 844 },
    { path: "/stories", width: 1280, height: 800 },
    { path: "/games", width: 390, height: 844 },
    { path: "/games/coloring-book", width: 390, height: 844 },
    { path: "/adventures", width: 390, height: 844 },
    { path: "/story/ep-27/play", width: 390, height: 844 },
    { path: "/games/candy-match", width: 390, height: 844 },
    { path: "/games/dino-sushi", width: 390, height: 844 },
  ] as const) {
    test(`${path}（${width}）不掛去玩 dock`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "去玩" })).toHaveCount(
        0,
      );
    });
  }
});

test.describe("頂欄回到 Landing 第一屏", () => {
  test("已在後面幾段時，點首頁捲回第一段", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page
      .locator("#segment-stories")
      .getByRole("link", { name: "捲動到下一個專區" })
      .click();
    await expect
      .poll(
        async () =>
          (await page.locator("#segment-health").boundingBox())?.y ?? Infinity,
        { timeout: 5_000 },
      )
      .toBeLessThan(200);
    await page.getByRole("group", { name: "常用" }).getByRole("link", { name: "首頁" }).click();
    await expect
      .poll(
        async () =>
          (await page.locator("#segment-stories").boundingBox())?.y ?? Infinity,
        { timeout: 5_000 },
      )
      .toBeLessThan(120);
  });

  test("已在後面幾段時，點品牌捲回第一段", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.locator("#segment-health").evaluate((el) => {
      const root = document.querySelector<HTMLElement>("[data-landing-scroll]");
      if (!root) return;
      root.scrollTo({
        top:
          el.getBoundingClientRect().top -
          root.getBoundingClientRect().top +
          root.scrollTop,
        behavior: "instant",
      });
    });
    await expect
      .poll(
        async () =>
          (await page.locator("#segment-health").boundingBox())?.y ?? Infinity,
        { timeout: 5_000 },
      )
      .toBeLessThan(200);
    await page
      .getByTestId("site-nav-bar")
      .getByRole("link", { name: "車車遊樂園", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (await page.locator("#segment-stories").boundingBox())?.y ?? Infinity,
        { timeout: 5_000 },
      )
      .toBeLessThan(120);
  });
});

test.describe("首頁沒有頁尾 snap pane", () => {
  test("三段之後不再接 landing-foot", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");
    await expect(page.locator("#landing-foot")).toHaveCount(0);
    await expect(page.locator("footer")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "捲動到頁尾" }),
    ).toHaveCount(0);
    await expect(
      page.locator("#segment-picture-books").getByRole("link", { name: "捲動回第一個專區" }),
    ).toBeVisible();
  });
});

/**
 * 夜間抽屜（2026-08-31）。純 CSS 契約測試擋不住這一輪的兩個真實破口：
 * 開啟態頂欄文字曾經只有 1.48:1、頂欄與面板曾有 3.78:1 的色帶，
 * 兩者都要「合成後的實際像素」才量得到（backdrop-filter、color-mix 皆是渲染期才解析）。
 */
test.describe("夜間漢堡抽屜", () => {
  /** 從截圖 buffer 取「出現最多次的顏色」＝該區域的底色（合成後的真實像素）。 */
  const sampleBg = async (buf: Buffer): Promise<number[]> => {
    const { data } = await sharp(buf)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const counts = new Map<string, number>();
    for (let i = 0; i < data.length; i += 3) {
      const k = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const top = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    return top.split(",").map(Number);
  };

  const srgb = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = ([r, g, b]: number[]) =>
    0.2126 * srgb(r / 255) + 0.7152 * srgb(g / 255) + 0.0722 * srgb(b / 255);
  const contrast = (a: number[], b: number[]) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  for (const width of [390, 1280]) {
    test(`${width}px：頂欄↔面板無色帶，且開啟態頂欄文字過 AA`, async ({ page }) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem(
            "chechecar.progress.v1",
            JSON.stringify({ preferences: { theme: "night" } }),
          );
        } catch {}
      });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await page.evaluate(() =>
        document.documentElement.setAttribute("data-theme", "night"),
      );
      await page.getByRole("button", { name: "選單", exact: true }).click();
      await page.waitForTimeout(600);

      // **真的**取合成後像素：頂欄是半透明毛玻璃（backdrop-filter + alpha 0.87），
      // 讀 getComputedStyle().backgroundColor 拿到的是宣告值、不含它疊在頁面上的實際結果。
      const box = await page.evaluate((w: number) => {
        const bar = document.querySelector("header")!;
        const surface = w >= 980 ? bar.querySelector("div")! : bar;
        const panel = bar.querySelector("nav")!;
        const r = (el: Element) => {
          const b = el.getBoundingClientRect();
          return { x: b.x, y: b.y, width: b.width, height: b.height };
        };
        return { surface: r(surface), panel: r(panel) };
      }, width);

      // 取樣：頂欄右段空白（漢堡左側）、面板最下緣空白
      const [surfacePx, panelPx] = await Promise.all([
        sampleBg(
          await page.screenshot({
            clip: {
              x: box.surface.x + box.surface.width * 0.62,
              y: box.surface.y + 6,
              width: 40,
              height: Math.max(6, box.surface.height - 12),
            },
          }),
        ),
        sampleBg(
          await page.screenshot({
            clip: {
              x: box.panel.x + 8,
              y: box.panel.y + box.panel.height - 14,
              width: Math.min(200, box.panel.width - 16),
              height: 8,
            },
          }),
        ),
      ]);
      // 文字色不受 alpha 影響（純色），直接讀 computed 即可
      const textPx = await page.evaluate((w: number) => {
        const bar = document.querySelector("header")!;
        const surface = w >= 980 ? bar.querySelector("div")! : bar;
        const css = getComputedStyle(surface).color;
        const n = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        // `color-mix()` 在 Chromium 解析成 `color(srgb 0.54 …)`——**0–1 浮點**，
        // 當成 0–255 讀會讓每個色都近黑、任意兩色對比恆為 ~1:1（本測試曾因此假綠）。
        return css.startsWith("color(") ? n.map((v) => v * 255) : n;
      }, width);
      const rgb = { surface: surfacePx, panel: panelPx, text: textPx };

      // 色帶：舊式 38%+--bg 是 3.78:1；現行 10%+--nav-panel-bg 計算值 1.34:1
      expect(contrast(rgb.surface, rgb.panel)).toBeLessThan(2);
      // 開啟態頂欄文字：舊值 color-mix(--landing-nav-ink 48%, --ink) 僅 1.48:1
      expect(contrast(rgb.text, rgb.surface)).toBeGreaterThanOrEqual(4.5);
      // 面板不得偏藍：舊暖夜靛 --bg #1e2438 的 b−r = +26；現行面板 b−r = −20
      expect(rgb.panel[2] - rgb.panel[0]).toBeLessThan(10);
    });
  }
});

/**
 * 日間抽屜必須與頂欄同桃色，選中底才不會在白板上讀成灰米色島。
 * 上下均勻＝沒有 `--gloss` 頂緣高光。390／1280 同一套規則，對齊電腦版。
 */
test.describe("日間漢堡抽屜選中底", () => {
  // 測的是日間主題，不能交給當下時間決定（CI 是 UTC，台灣上午會落在睡前時段）。
  test.beforeEach(({ page }) => pinTheme(page, "light"));

  const sampleBg = async (buf: Buffer): Promise<number[]> => {
    const { data } = await sharp(buf)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const counts = new Map<string, number>();
    for (let i = 0; i < data.length; i += 3) {
      const k = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const top = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    return top.split(",").map(Number);
  };

  const measure = async (page: import("@playwright/test").Page, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/characters");
    if (width < 980) {
      await page.evaluate(() => window.scrollTo(0, 420));
    }
    await page.getByRole("button", { name: "選單", exact: true }).click();
    const current = page.getByRole("link", { name: "角色圖鑑" });
    await expect(current).toHaveAttribute("aria-current", "page");
    const other = page.getByRole("link", { name: "全部故事" });
    await expect(other).toBeVisible();
    await page.waitForTimeout(200);

    const [currentBox, otherBox] = await Promise.all([
      current.boundingBox(),
      other.boundingBox(),
    ]);
    expect(currentBox, "選中列沒有版面盒").not.toBeNull();
    expect(otherBox, "未選中列沒有版面盒").not.toBeNull();
    const box = currentBox!;
    const rest = otherBox!;
    const fillX = box.x + Math.min(box.width * 0.62, box.width - 48);
    const restX = rest.x + Math.min(rest.width * 0.62, rest.width - 48);

    const clipAt = (x: number, y: number, w: number, h: number) =>
      page.screenshot({ clip: { x, y, width: w, height: h } });

    const [center, top, bottom, panel] = await Promise.all([
      sampleBg(await clipAt(fillX, box.y + box.height / 2 - 4, 40, 8)),
      sampleBg(await clipAt(fillX, box.y + 3, 40, 3)),
      sampleBg(await clipAt(fillX, box.y + box.height - 6, 40, 3)),
      sampleBg(await clipAt(restX, rest.y + rest.height / 2 - 4, 40, 8)),
    ]);

    let bar: number[] | null = null;
    if (width < 980) {
      const barEl = page.getByTestId("site-nav-bar");
      const barBox = await barEl.boundingBox();
      expect(barBox, "頂欄沒有版面盒").not.toBeNull();
      bar = await sampleBg(
        await clipAt(
          barBox!.x + barBox!.width * 0.45,
          barBox!.y + 8,
          40,
          Math.max(6, barBox!.height - 16),
        ),
      );
    }
    return { center, top, bottom, panel, bar };
  };

  const channelDelta = (a: number[], b: number[]) =>
    Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

  test("390 與 1280：面板桃色、選中底上下均勻、兩斷點同色族", async ({
    page,
  }) => {
    const mobile = await measure(page, 390);
    const desktop = await measure(page, 1280);

    for (const [label, sample] of [
      ["390 面板", mobile.panel],
      ["1280 面板", desktop.panel],
    ] as const) {
      // `--landing-nav-cta-bg` #fff8f2 = 255,248,242；白底會是 255,255,255
      expect(sample[0], `${label} 應偏暖紅`).toBeGreaterThanOrEqual(248);
      expect(sample[1], `${label} 不得是純白（G 會到 255）`).toBeLessThan(254);
      expect(sample[0] - sample[2], `${label} 應是桃色不是灰`).toBeGreaterThanOrEqual(8);
    }

    for (const [label, sample] of [
      ["390 選中", mobile.center],
      ["1280 選中", desktop.center],
    ] as const) {
      expect(sample[0], `${label} R`).toBeGreaterThan(sample[1]);
      expect(sample[1], `${label} G`).toBeGreaterThan(sample[2]);
      // 疊在白板上的同一層褐 R−B 只有 ~11（灰米色島）；疊在桃色板上約 22
      expect(sample[0] - sample[2], `${label} 不得是灰米色島`).toBeGreaterThanOrEqual(16);
    }

    expect(channelDelta(mobile.top, mobile.bottom), "390 選中列上下不均（疑似 gloss）").toBeLessThan(8);
    expect(channelDelta(desktop.top, desktop.bottom), "1280 選中列上下不均（疑似 gloss）").toBeLessThan(8);
    expect(channelDelta(mobile.center, desktop.center), "手機選中底未對齊電腦版").toBeLessThan(12);
    expect(channelDelta(mobile.panel, desktop.panel), "手機面板未對齊電腦版").toBeLessThan(12);
    expect(mobile.bar, "390 開啟態頂欄應取到像素").not.toBeNull();
    expect(mobile.bar![1], "390 開啟態頂欄不得合成灰帶").toBeLessThan(254);
    expect(mobile.bar![0] - mobile.bar![2], "390 開啟態頂欄應是桃色").toBeGreaterThanOrEqual(8);
    expect(channelDelta(mobile.bar!, mobile.panel), "390 開啟態頂欄未銜接面板").toBeLessThan(12);
  });
});


/**
 * 段底黏土圓鈕是可點換段控制，與 CTA／嘟嘟同一底列。
 * 守住：可見、≥44×44、互不重疊、點得到、點了真的換段（含短轉場後仍對齊）。
 */
test.describe("首頁手機換段出口", () => {
  for (const width of [320, 390, 767] as const) {
    test(`${width}px：往下鍵可點且換段`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.goto("/");
      const skip = page
        .locator("#segment-stories")
        .getByRole("link", { name: "捲動到下一個專區" });
      const cta = page
        .locator("#segment-stories")
        .getByRole("link", { name: /車車遊樂園的故事/ });
      await expect(skip).toBeVisible();
      const skipBox = await skip.boundingBox();
      expect(skipBox, "往下鍵沒有版面盒").not.toBeNull();
      expect(skipBox!.width).toBeGreaterThanOrEqual(44);
      expect(skipBox!.height).toBeGreaterThanOrEqual(44);
      await expectNoOverlap(skip, cta, `${width}px 往下鍵不得蓋住分區 CTA`);
      await expectNoOverlap(
        skip,
        page.getByRole("button", { name: /小紅豆金龜車/ }),
        `${width}px 往下鍵不得蓋住嘟嘟`,
      );
      await expectHitTestable(page, cta, `${width}px 分區 CTA`);
      await expectHitTestable(page, skip, `${width}px 往下鍵`);

      await skip.click();
      // 第二段是好習慣。睡前段已移除，不能再等名稱含「睡前」的 region。
      await expect
        .poll(
          async () =>
            (await page.locator("#segment-health").boundingBox())?.y ?? Infinity,
          { timeout: 5_000 },
        )
        .toBeLessThan(760);
    });
  }

  test("最後一段往上鍵捲回第一屏", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await page.goto("/");
    await page.locator("#segment-picture-books").evaluate((el) => {
      const root = document.querySelector<HTMLElement>("[data-landing-scroll]");
      if (!root) return;
      root.scrollTo({
        top:
          el.getBoundingClientRect().top -
          root.getBoundingClientRect().top +
          root.scrollTop,
        behavior: "instant",
      });
    });
    const skip = page
      .locator("#segment-picture-books")
      .getByRole("link", { name: "捲動回第一個專區" });
    await expect(skip).toBeVisible();
    const skipBox = await skip.boundingBox();
    expect(skipBox, "往上鍵沒有版面盒").not.toBeNull();
    expect(skipBox!.width).toBeGreaterThanOrEqual(44);
    expect(skipBox!.height).toBeGreaterThanOrEqual(44);
    await skip.click();
    await expect
      .poll(
        async () =>
          (await page.locator("#segment-stories").boundingBox())?.y ?? Infinity,
        { timeout: 5_000 },
      )
      .toBeLessThan(120);
  });
});
