import { expect, test, type Page } from "@playwright/test";

/**
 * 頂欄「收聽」「給爸媽」下拉的幾何契約。
 *
 * `e2e/subscribe.spec.ts` 測的是 `/subscribe` **頁面表單**，與 `SiteNavBar`
 * 的連接下拉是兩個不同的東西。幾何缺陷與修法見
 * `SubscribeMenu.module.css` 的 ≤480 錨點註解。
 */

/** 頂欄（SiteNavBar）是 body 層第一個 header；內頁另有 SiteHeader。 */
function navBar(page: Page) {
  return page.locator("header").first();
}

function listenTrigger(page: Page) {
  return navBar(page).getByRole("button", { name: "收聽" });
}

/** 只在 ≥980 出現。 */
function parentsTrigger(page: Page) {
  return navBar(page).getByRole("button", { name: "給爸媽" });
}

async function openListen(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/stories");
  const trigger = listenTrigger(page);
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("menu")).toBeVisible();
  return trigger;
}

async function dropdownGeometry(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector('[role="menu"]');
    if (!menu) throw new Error("頂欄下拉不存在");
    const r = menu.getBoundingClientRect();
    const items = [...menu.querySelectorAll("a")].map((a) => {
      const b = a.getBoundingClientRect();
      return {
        label: a.textContent?.trim() ?? "",
        left: b.left,
        right: b.right,
        top: b.top,
        bottom: b.bottom,
      };
    });
    return {
      menu: { left: r.left, right: r.right, top: r.top, bottom: r.bottom },
      items,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
}

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  // CSS 行為的實際切換點：480 套用新錨定、481 走原本的 .wrap 錨定
  { width: 480, height: 800 },
  { width: 481, height: 800 },
  { width: 768, height: 1024 },
  // 頂欄 980 斷點兩側：<980 漢堡＋一般頂欄，≥980 懸浮膠囊
  { width: 979, height: 720 },
  { width: 980, height: 720 },
  { width: 1280, height: 800 },
] as const;

test.describe("頂欄收聽下拉：幾何", () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.width}px：下拉完整在畫面內，不溢出左右邊`, async ({ page }) => {
      await openListen(page, vp.width, vp.height);
      const geo = await dropdownGeometry(page);

      expect(geo.menu.left).toBeGreaterThanOrEqual(8);
      expect(geo.menu.right).toBeLessThanOrEqual(geo.innerWidth - 8);
      // 靜默裁切不會撐大 scrollWidth，故此項是輔助而非主要斷言
      expect(geo.scrollWidth).toBeLessThanOrEqual(geo.innerWidth);

      expect(geo.items.length).toBeGreaterThan(1);
      for (const item of geo.items) {
        expect(item.left, `${item.label} 左緣`).toBeGreaterThanOrEqual(0);
        expect(item.right, `${item.label} 右緣`).toBeLessThanOrEqual(
          geo.innerWidth,
        );
        expect(item.bottom, `${item.label} 下緣`).toBeLessThanOrEqual(
          geo.innerHeight,
        );
      }
    });
  }

  test("240px 極窄：仍不溢出（min-width 的 264px 轉折點以下）", async ({
    page,
  }) => {
    await openListen(page, 240, 600);
    const geo = await dropdownGeometry(page);
    expect(geo.menu.left).toBeGreaterThanOrEqual(0);
    expect(geo.menu.right).toBeLessThanOrEqual(geo.innerWidth);
  });

  test("1280px：下拉水平跨距須包住收聽鍵（指向關係）", async ({ page }) => {
    const trigger = await openListen(page, 1280, 800);
    const geo = await dropdownGeometry(page);
    const box = (await trigger.boundingBox())!;
    expect(geo.menu.left).toBeLessThanOrEqual(box.x);
    expect(geo.menu.right).toBeGreaterThanOrEqual(box.x + box.width);
  });

  /**
   * ≤480 的 `.wrap { position: static }` **不得**被推廣到全寬度：`.panel`
   * 也是 `.inner` 的子節點且 ≥980 用 `right: 16px`，全域套用會讓收聽下拉與
   * 漢堡抽屜共用右緣、開在同一個位置。沒有這條，把 media query 拿掉仍全綠。
   */
  test("1280px：下拉不得與漢堡抽屜共用右緣（≥980 紅線）", async ({ page }) => {
    await openListen(page, 1280, 800);
    const menuRight = (await dropdownGeometry(page)).menu.right;

    await page.keyboard.press("Escape");
    await navBar(page).getByRole("button", { name: /選單/ }).click();
    const panelRight = await page.evaluate(() => {
      const panel = document.querySelector('nav[aria-label="網站選單"]');
      return panel!.getBoundingClientRect().right;
    });

    expect(Math.abs(menuRight - panelRight)).toBeGreaterThan(1);
  });
});

test.describe("頂欄連接下拉：互動契約不得回歸", () => {
  for (const viewport of [
    { width: 412, height: 915 },
    { width: 1440, height: 900 },
  ]) {
    test(`${viewport.width}px：頂欄下拉可以用方向鍵循環移動焦點`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/stories");

      const triggers =
        viewport.width >= 980 ? [parentsTrigger(page), listenTrigger(page)] : [listenTrigger(page)];
      for (const trigger of triggers) {
        await trigger.press("Enter");
        const items = page.getByRole("menu").getByRole("menuitem");
        await expect(items.first()).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(items.nth(1)).toBeFocused();
        await page.keyboard.press("ArrowUp");
        await expect(items.first()).toBeFocused();
        await page.keyboard.press("ArrowUp");
        await expect(items.last()).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(items.first()).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("menu")).toHaveCount(0);
        await expect(trigger).toBeFocused();
      }
    });
  }

  test("Esc 關閉並把焦點還給觸發鍵", async ({ page }) => {
    const trigger = await openListen(page, 360, 800);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("點浮層外部關閉", async ({ page }) => {
    const trigger = await openListen(page, 360, 800);
    // 刻意點頁尾空白：/stories 中段滿是故事卡，點下去會導頁，
    // 之後 trigger 在新頁面重新解析仍回報 aria-expanded=false → 假綠
    await page.locator("footer").click({ position: { x: 5, y: 5 } });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("同時只開一個浮層：開收聽時漢堡抽屜必須是關的", async ({ page }) => {
    await openListen(page, 360, 800);
    const menuBtn = navBar(page).getByRole("button", { name: /選單/ });
    await expect(menuBtn).toHaveAttribute("aria-expanded", "false");

    await menuBtn.click();
    await expect(menuBtn).toHaveAttribute("aria-expanded", "true");
    await expect(listenTrigger(page)).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("給爸媽與收聽互斥，同時只開一個", async ({ page }) => {
    await openListen(page, 1280, 800);
    await parentsTrigger(page).click();
    await expect(parentsTrigger(page)).toHaveAttribute("aria-expanded", "true");
    await expect(listenTrigger(page)).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("menu")).toHaveCount(1);
  });

  test("橫放手機：收聽清單自己捲，最後一列到得了", async ({ page }) => {
    await openListen(page, 844, 390);
    expect((await dropdownGeometry(page)).menu.bottom).toBeLessThanOrEqual(390);
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("menuitem").last()).toBeFocused();
    await expect(page.getByRole("menuitem").last()).toBeInViewport();
  });
});
