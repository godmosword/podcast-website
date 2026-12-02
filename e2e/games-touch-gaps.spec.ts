import { expect, test, type Locator, type Page } from "@playwright/test";
import { dismissCandyIntro } from "./candy-helpers";

/**
 * 現有遊戲 e2e 多半用 click()，沒鎖住這幾件：
 * 消消樂滑動門檻與家長齒輪短按、著色桶拖動不當成填色、壽司手指滑出料位不加料。
 * 尺寸與「不要改版面」以現況為準：兒童主操作 ≥48px（320 寬色塊維持 44px），相鄰色塊間距 ≥8px。
 */

const PHONE = { width: 390, height: 844 };
const NARROW = { width: 320, height: 568 };
const LANDSCAPE = { width: 844, height: 390 };

type Box = { x: number; y: number; width: number; height: number };

async function hitTarget(locator: Locator) {
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const at = document.elementFromPoint(x, y);
    return {
      inView:
        rect.width > 0 &&
        rect.height > 0 &&
        rect.top >= -1 &&
        rect.left >= -1 &&
        rect.bottom <= window.innerHeight + 1 &&
        rect.right <= window.innerWidth + 1,
      width: rect.width,
      height: rect.height,
      hit: Boolean(at && (at === el || el.contains(at))),
    };
  });
}

async function expectHittable(locator: Locator, label: string, min: number) {
  await locator.scrollIntoViewIfNeeded();
  const hit = await hitTarget(locator);
  expect(hit.inView, `${label} 在畫面內`).toBe(true);
  expect(hit.width, `${label} 寬`).toBeGreaterThanOrEqual(min);
  expect(hit.height, `${label} 高`).toBeGreaterThanOrEqual(min);
  expect(hit.hit, `${label} 中心點得到`).toBe(true);
}

async function holdOpen(page: Page, gate: Locator) {
  const box = (await gate.boundingBox()) as Box;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await expect(page.getByRole("dialog", { name: "家長工具" })).toBeVisible();
  await page.mouse.up();
}

test.describe("消消樂：家長齒輪與棋盤觸控", () => {
  for (const vp of [NARROW, LANDSCAPE]) {
    test(`${vp.width}×${vp.height}：短按齒輪不開挑戰，按住才開，開始鈕按得到`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: /開始冒險/ }).click();
      await expect(page.getByTestId("candy-match-map")).toBeVisible();

      const gate = page.getByRole("button", { name: "家長工具", exact: true });
      const start = page.locator("button[data-next='true']");
      await expectHittable(gate, "家長齒輪", 48);
      await expectHittable(start, "下一站開始", 48);
      await expect(page.getByRole("radio")).toHaveCount(0);

      const box = (await gate.boundingBox()) as Box;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.up();
      await expect(page.getByTestId("adult-gate-hint")).toHaveText("大人請按住");
      await expect(page.getByRole("dialog", { name: "家長工具" })).toHaveCount(0);
      await expect(page.getByRole("radio")).toHaveCount(0);

      await holdOpen(page, gate);
      const dialog = page.getByRole("dialog", { name: "家長工具" });
      const dialogBox = (await dialog.boundingBox()) as Box;
      expect(dialogBox.y).toBeGreaterThanOrEqual(0);
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(vp.height + 1);
      expect(dialogBox.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(vp.width + 1);
      await expectHittable(dialog.getByRole("button", { name: "挑戰", exact: true }), "挑戰", 48);
      await page.getByRole("button", { name: "關閉", exact: true }).click();
      await expect(page.getByRole("radio")).toHaveCount(0);

      await holdOpen(page, gate);
      await dialog.getByRole("button", { name: "挑戰", exact: true }).click();
      await page.getByRole("button", { name: "關閉", exact: true }).click();
      await expect(page.getByRole("radio", { name: /輕鬆冒險/ })).toHaveAttribute("aria-checked", "true");
      await expect(page.getByRole("radio", { name: /挑戰冒險/ })).toHaveAttribute("aria-checked", "false");

      const saved = await page.evaluate(() => {
        const raw = JSON.parse(localStorage.getItem("cheche:progress") ?? "{}");
        return raw.preferences?.gameKit ?? {};
      });
      expect(saved.candyMatchChallengeUnlocked).toBe(true);
      expect(saved.candyMatchMode ?? null).not.toBe("challenge");
    });

    test(`${vp.width}×${vp.height}：微移是點選，滑向棋盤外不交換，滑向教學格才換`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/games/candy-match");
      await page.getByRole("button", { name: /開始冒險/ }).click();
      await page.locator("button[data-next='true']").click();
      await dismissCandyIntro(page);

      const board = page.getByTestId("candy-match-board");
      await expect(board).toBeVisible();
      const cell = board.locator("button").first();
      const cellBox = (await cell.boundingBox()) as Box;
      expect(Math.min(cellBox.width, cellBox.height)).toBeGreaterThanOrEqual(48);

      const hint = page.getByRole("button", { name: "提示", exact: true });
      await expectHittable(hint, "提示", 48);

      const labels = () =>
        board.locator("button").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label")));
      const before = await labels();

      const edge = board.locator("button[data-cell='0']");
      await edge.scrollIntoViewIfNeeded();
      const edgeBox = (await edge.boundingBox()) as Box;
      const midY = edgeBox.y + edgeBox.height / 2;
      await page.mouse.move(edgeBox.x + 18, midY);
      await page.mouse.down();
      await page.mouse.move(edgeBox.x + 24, midY + 4);
      await page.mouse.up();
      await expect(edge).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("[data-teach='true']")).toHaveCount(2);
      expect(await labels()).toEqual(before);

      await page.mouse.move(edgeBox.x + 18, midY);
      await page.mouse.down();
      await page.mouse.move(edgeBox.x - 16, midY, { steps: 4 });
      await page.mouse.up();
      await expect(page.locator("[data-teach='true']")).toHaveCount(2);
      expect(await labels()).toEqual(before);

      const teach = page.locator("[data-teach='true']");
      const points = await teach.evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        }),
      );
      const from = points[0]!;
      const to = points[1]!;
      const horizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
      const dest = horizontal
        ? { x: from.x + Math.sign(to.x - from.x) * 24, y: from.y }
        : { x: from.x, y: from.y + Math.sign(to.y - from.y) * 24 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(dest.x, dest.y, { steps: 4 });
      await page.mouse.up();
      await expect(teach).toHaveCount(0);
      expect(await labels()).not.toEqual(before);
    });
  }
});

test.describe("著色本：誤觸與拇指可及", () => {
  async function openCanvas(page: Page) {
    await page.goto("/games/coloring-book");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "開始塗", exact: true }).click();
    await page.getByRole("button", { name: /^著色：/ }).first().click();
    await page.waitForSelector("canvas");
    await page.waitForFunction(() => !document.body.textContent?.includes("載入線稿中"));
  }

  for (const vp of [NARROW, LANDSCAPE]) {
    test(`${vp.width}×${vp.height}：色塊與畫具按得到，短按齒輪不開家長工具`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openCanvas(page);

      const minSwatch = vp.width < 340 ? 44 : 48;
      for (const name of ["蠟筆", "填滿", "擦掉"]) {
        await expectHittable(page.getByRole("button", { name, exact: true }), name, 48);
      }
      const swatches = page.getByRole("option");
      await expect(swatches).toHaveCount(12);
      await expectHittable(swatches.first(), "色塊", minSwatch);

      const gaps = await page.evaluate(() => {
        const rects = [...document.querySelectorAll('[role="option"]')].map((el) => el.getBoundingClientRect());
        const sorted = [...rects].sort((a, b) => a.top - b.top || a.left - b.left);
        const rowGaps: number[] = [];
        for (let i = 1; i < sorted.length; i += 1) {
          const prev = sorted[i - 1]!;
          const next = sorted[i]!;
          if (Math.abs(prev.top - next.top) < 4) rowGaps.push(next.left - prev.right);
        }
        return rowGaps;
      });
      expect(gaps.length).toBeGreaterThan(0);
      for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(7.5);

      const gate = page.getByRole("button", { name: "家長工具", exact: true });
      await expectHittable(gate, "家長齒輪", 48);
      const box = (await gate.boundingBox()) as Box;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.up();
      await expect(page.getByTestId("adult-gate-hint")).toHaveText("大人請按住");
      await expect(page.getByRole("dialog", { name: "家長工具" })).toHaveCount(0);

      await holdOpen(page, gate);
      const dialog = page.getByRole("dialog", { name: "家長工具" });
      const dialogBox = (await dialog.boundingBox()) as Box;
      expect(dialogBox.y).toBeGreaterThanOrEqual(-1);
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(vp.height + 1);
      expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(vp.width + 1);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vp.width + 1);
    });
  }

  for (const vp of [PHONE, LANDSCAPE]) {
    test(`${vp.width}×${vp.height}：油漆桶拖過 10px 不填色，點住才填`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openCanvas(page);
      await page.getByRole("button", { name: "填滿", exact: true }).click();
      const canvas = page.locator("canvas");
      const box = (await canvas.boundingBox()) as Box;
      const pointer = {
        bubbles: true,
        pointerType: "touch" as const,
        button: 0,
        buttons: 1,
      };
      const start = { clientX: box.x + box.width * 0.35, clientY: box.y + box.height * 0.4 };
      await canvas.dispatchEvent("pointerdown", { ...pointer, pointerId: 1, ...start });
      await canvas.dispatchEvent("pointermove", {
        ...pointer,
        pointerId: 1,
        clientX: start.clientX + 28,
        clientY: start.clientY,
      });
      await canvas.dispatchEvent("pointerup", {
        ...pointer,
        buttons: 0,
        pointerId: 1,
        clientX: start.clientX + 28,
        clientY: start.clientY,
      });
      await expect(page.getByRole("button", { name: "我塗好了" })).toHaveCount(0);

      const tap = { clientX: box.x + 8, clientY: box.y + 8 };
      await canvas.dispatchEvent("pointerdown", { ...pointer, pointerId: 3, ...tap });
      await canvas.dispatchEvent("pointerup", { ...pointer, buttons: 0, pointerId: 3, ...tap });
      await expect(page.getByRole("button", { name: "我塗好了" })).toBeVisible();
    });
  }
});

test.describe("多多壽司屋：滑出料位與橫向按得到", () => {
  for (const vp of [PHONE, LANDSCAPE]) {
    test(`${vp.width}×${vp.height}：手指滑出料位不加料，點一下再補上 click 也只加一層`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto("/games/dino-sushi");
      await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
      await page.getByRole("button", { name: "選握壽司" }).click();
      const topping = page.getByRole("group", { name: "壽司料" }).getByRole("button").first();
      const serve = page.getByRole("button", { name: /^(送給.+|給多多吃)$/ });
      await expectHittable(topping, "料", 48);
      await expectHittable(serve, "送出", 48);

      const box = (await topping.boundingBox()) as Box;
      const y = box.y + box.height / 2;
      const pointer = { bubbles: true, pointerType: "touch" as const, button: 0, buttons: 1, pointerId: 1 };
      await topping.dispatchEvent("pointerdown", { ...pointer, clientX: box.x + box.width - 2, clientY: y });
      await topping.dispatchEvent("pointerup", {
        ...pointer,
        buttons: 0,
        clientX: box.x + box.width + 4,
        clientY: y,
      });
      await expect(page.getByRole("button", { name: /^拿掉/ })).toHaveCount(0);

      const center = { clientX: box.x + box.width / 2, clientY: y };
      await topping.dispatchEvent("pointerdown", { ...pointer, ...center });
      await topping.dispatchEvent("pointerup", { ...pointer, buttons: 0, ...center });
      await topping.dispatchEvent("click", { bubbles: true, detail: 1 });
      await expect(page.getByRole("button", { name: /^拿掉/ })).toHaveCount(1);
    });
  }
});
