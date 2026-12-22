import { expect, test, type Locator, type Page } from "@playwright/test";
import { pinClassicSushiDay } from "./helpers/dino-sushi";

/**
 * 多多壽司屋結算與貼紙書（2026-10-16 實玩審 批次 R）。
 * 新存檔第一輪點餐會一次拿十幾張貼紙，最容易把結算撐破，所以每個測試都從新存檔玩一輪。
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __dinoSushiSeed?: number }).__dinoSushiSeed = 7;
  });
  await pinClassicSushiDay(page);
});

/** 照第 n 單的泡泡選飯、放料、送出；skipLast 時少放最後一樣（多多不吃）。 */
async function serveOrder(page: Page, n: number, opts: { skipLast?: boolean } = {}) {
  const label = await page.getByRole("img", { name: new RegExp(`^第 ${n} 單`) }).getAttribute("aria-label");
  const [base, ...toppings] = label!.split("想吃：")[1]!.split("、");
  await page.getByRole("button", { name: `選${base}`, exact: true }).click();
  const put = opts.skipLast ? toppings.slice(0, -1) : toppings;
  for (const t of put) await page.getByRole("button", { name: `加${t}`, exact: true }).click();
  await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
  return toppings;
}

async function waitServed(page: Page, n: number) {
  await expect(
    page.getByRole("img", { name: `吃完 ${n} 盤` }).or(page.getByTestId("dino-sushi-result")).first(),
  ).toBeVisible();
}

/** retrySecond：第 2 單先少放一樣、補上再送（多多說「好好吃」而不是「最愛」）。 */
async function finishRound(page: Page, opts: { retrySecond?: boolean } = {}) {
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  for (let n = 1; n <= 5; n++) {
    if (n === 2 && opts.retrySecond) {
      const toppings = await serveOrder(page, n, { skipLast: true });
      await page.getByRole("button", { name: `加${toppings.at(-1)}`, exact: true }).click();
      await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
    } else {
      await serveOrder(page, n);
    }
    await waitServed(page, n);
  }
  await expect(page.getByTestId("dino-sushi-result")).toBeVisible();
}

/** 等結算裡會結束的動畫都播完（迴轉帶是無限循環，不等它）。 */
async function settledResult(result: Locator) {
  await result.evaluate(async (el) => {
    await document.fonts.ready;
    const finite = el
      .getAnimations({ subtree: true })
      .filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.all(finite.map((a) => a.finished.catch(() => null)));
  });
}

for (const vp of [
  { width: 390, height: 844 },
  { width: 390, height: 664 },
  { width: 430, height: 739 },
  { width: 320, height: 568 },
  { width: 1280, height: 800 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
]) {
  test(`${vp.width}×${vp.height}：首輪新貼紙不裁切，「放進貼紙書」在畫面內`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await finishRound(page);
    const result = page.getByTestId("dino-sushi-result");
    await expect(result.getByRole("button", { name: "放進貼紙書" })).toBeVisible();
    await settledResult(result);
    const geo = await result.evaluate((overlay) => {
      const box = overlay.getBoundingClientRect();
      const visibleBottom = Math.min(box.bottom, window.innerHeight);
      const book = [...overlay.querySelectorAll("button")]
        .find((b) => b.textContent?.includes("放進貼紙書"))!
        .getBoundingClientRect();
      const grid = overlay.querySelector("ul")!;
      const g = grid.getBoundingClientRect();
      const cells = [...grid.children].map((li) => li.getBoundingClientRect());
      return {
        bookTop: book.top - Math.max(box.top, 0),
        bookBottomRoom: visibleBottom - book.bottom,
        cellsInside: cells.every((c) => c.width > 0 && c.left >= g.left - 0.5 && c.right <= g.right + 0.5),
        sideScroll: overlay.scrollWidth - overlay.clientWidth,
      };
    });
    expect(geo.bookTop, "書鈕上緣在結算可見範圍內").toBeGreaterThanOrEqual(0);
    expect(geo.bookBottomRoom, "書鈕下緣在結算可見範圍內").toBeGreaterThanOrEqual(0);
    expect(geo.cellsInside, "每格貼紙都在格子裡，不靠橫向捲動").toBe(true);
    expect(geo.sideScroll, "結算不橫向捲動").toBeLessThanOrEqual(0);
  });
}

test("844×390：按鈕列、「放進貼紙書」、回遊樂園在右欄，書鈕點得到", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/games/dino-sushi");
  await finishRound(page);
  const result = page.getByTestId("dino-sushi-result");
  await settledResult(result);
  const box = async (l: Locator) => (await l.boundingBox())!;
  // 新存檔第一次通關第 4 天，標題是宣布下一天，不是「朋友都吃飽飽！」
  const title = await box(result.getByRole("heading", { name: "第 5 天開了！" }));
  const replay = await box(result.getByRole("button", { name: "再做一輪" }));
  const bookBtn = result.getByRole("button", { name: "放進貼紙書" });
  const book = await box(bookBtn);
  const hub = await box(result.getByRole("link", { name: "回遊樂園" }));
  for (const right of [replay, book, hub]) expect(right.x).toBeGreaterThan(title.x + title.width);
  await bookBtn.focus();
  await page.keyboard.press("Enter");
  // Enter 只開書，不會被外框當成「再做一輪」
  await expect(page.getByTestId("dino-sushi-sticker-book")).toBeVisible();
  await expect(page.getByRole("img", { name: /^第 1 單/ })).toHaveCount(0);
});

test("放不下的收成「+N」：露出的張數＋N＝貼紙書裡的新貼紙；點「+N」打開貼紙書", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  // 標題頁進來就先拿到「第一次來」：先開一次書看過，書裡的「新」才只剩這一輪的
  await page.getByRole("button", { name: /^貼紙書，已收集/ }).click();
  await page.getByRole("button", { name: "回去" }).click();
  await finishRound(page);
  const result = page.getByTestId("dino-sushi-result");
  const more = result.locator("[data-fresh-more]");
  await expect(more).toBeVisible();
  const n = Number((await more.textContent())!.replace("+", ""));
  const shown = await result.locator("ul > li:not(:has([data-fresh-more]))").count();
  await expect(more).toHaveAccessibleName(`還有 ${n} 張，打開貼紙書`);
  await more.click();
  const book = page.getByTestId("dino-sushi-sticker-book");
  await expect(book).toBeVisible();
  await expect(book.locator('[data-new="true"]')).toHaveCount(shown + n);
});

test("減少動態：新貼紙直接出現，不彈", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await finishRound(page);
  const running = await page
    .getByTestId("dino-sushi-result")
    .locator("ul > li")
    .evaluateAll((cells) => cells.flatMap((li) => li.getAnimations()).length);
  expect(running).toBe(0);
});

test("沒拿到的星星提示帶上這輪做到幾盤", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  // 第 2 單先少放一樣：多多不吃，補上那樣再送才吃
  await finishRound(page, { retrySecond: true });
  const hints = page.getByRole("list", { name: "還能多拿星星" });
  await expect(hints).toContainText("5 盤都一次做對（4/5）");
  await expect(hints).not.toContainText("3 盤一次做對");
});

test.describe("貼紙書", () => {
  test("書、標題列、格子都不透明；鎖住的是暖棕剪影；捲到底標題列仍貼齊書頂", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: /^貼紙書，已收集/ }).click();
    const book = page.getByTestId("dino-sushi-sticker-book");
    await expect(book).toBeVisible();
    const look = await book.evaluate((el) => {
      const locked = el.querySelector<HTMLElement>('[data-locked="true"]')!;
      const pic = locked.querySelector<HTMLElement>("[data-kind]")!;
      const bar = el.querySelector<HTMLElement>("[data-book-bar]")!;
      return {
        bookImage: getComputedStyle(el).backgroundImage,
        barBg: getComputedStyle(bar).backgroundColor,
        lockedBg: getComputedStyle(locked).backgroundColor,
        silhouette: getComputedStyle(pic, "::before").backgroundColor,
        imgHidden: getComputedStyle(pic.querySelector("img")!).visibility,
      };
    });
    expect(look.bookImage).not.toMatch(/rgba\([^)]*,\s*0\.\d+\)/);
    expect(look.barBg).toBe("rgb(255, 248, 234)");
    expect(look.lockedBg).toBe("rgb(239, 228, 210)");
    expect(look.silhouette).toBe("rgb(184, 152, 112)");
    expect(look.imgHidden).toBe("hidden");
    const gap = await book.evaluate(async (el) => {
      el.scrollTo({ top: el.scrollHeight });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return el.querySelector("[data-book-bar]")!.getBoundingClientRect().top - el.getBoundingClientRect().top;
    });
    expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  });

  test("1280：一列六格置中，每格不超過 148px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: /^貼紙書，已收集/ }).click();
    const widths = await page
      .getByRole("region", { name: "來過的朋友" })
      .getByRole("button")
      .evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect()));
    expect(widths).toHaveLength(6);
    expect(new Set(widths.map((r) => Math.round(r.top))).size, "朋友一列").toBe(1);
    for (const r of widths) expect(r.width).toBeLessThanOrEqual(148.5);
  });

  test("新貼紙只在下面幾區時，開書會捲到它並閃一次；標題標出「新 1」", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/dino-sushi");
    // 第一輪就拿到「最愛」和「好好吃」，自由做吃到哪一種都不算新的
    await finishRound(page, { retrySecond: true });
    // 這輪的新貼紙先看過
    await page.getByTestId("dino-sushi-result").getByRole("button", { name: "放進貼紙書" }).click();
    await page.getByRole("button", { name: "回去" }).click();
    await page.getByRole("button", { name: "回標題" }).click();
    // 自由做：只用第一輪拿過的飯和料，吃飽後唯一的新貼紙是「驚喜」區的「自由做」
    await page.getByRole("button", { name: "自由做" }).click();
    await page.getByRole("button", { name: "選手捲" }).click();
    await page.getByRole("button", { name: "加小黃瓜" }).click();
    await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
    await expect(page.getByRole("img", { name: "吃完 1 盤" })).toBeVisible();
    await page.getByRole("button", { name: "多多吃飽了" }).click();
    await page.getByTestId("dino-sushi-result").getByRole("button", { name: "放進貼紙書" }).click();
    const book = page.getByTestId("dino-sushi-sticker-book");
    const fresh = book.locator('[data-new="true"]');
    await expect(fresh).toHaveCount(1);
    await expect(fresh).toHaveAttribute("data-sticker-id", "surprise-free");
    await expect(fresh).toHaveAttribute("data-flash", "true");
    await expect(book.getByRole("region", { name: "驚喜" }).locator("h3")).toHaveText("驚喜新 1");
    await expect
      .poll(() =>
        book.evaluate((el) => {
          const cell = el.querySelector('[data-new="true"]')!.getBoundingClientRect();
          const top = el.getBoundingClientRect().top + el.querySelector("[data-book-bar]")!.getBoundingClientRect().height;
          return el.scrollTop > 0 && cell.top >= top - 1 && cell.bottom <= el.getBoundingClientRect().bottom + 1;
        }),
      )
      .toBe(true);
    await expect(page.getByRole("button", { name: "回去" })).toBeFocused();
  });
});

test.describe("金盤", () => {
  /** 每個金盤：核准的黏土圖填滿原本的盤框，不再疊程式光澤或星星。 */
  async function goldBoxes(scope: Page | Locator) {
    return scope.locator("[data-gold-plate]").evaluateAll((plates) =>
      plates.map((plate) => {
        const r = (el: Element | null) => el!.getBoundingClientRect();
        const same = (a: DOMRect, b: DOMRect) =>
          Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && Math.abs(a.width - b.width) <= 1 && Math.abs(a.height - b.height) <= 1;
        const img = plate instanceof HTMLImageElement ? plate : plate.querySelector("img");
        return {
          fillsContainer: same(r(plate), r(plate.parentElement)),
          src: img?.getAttribute("src") ?? "",
          extras: plate.querySelectorAll("[data-gold-shine], [data-gold-star]").length,
          width: r(plate).width,
        };
      }),
    );
  }

  test("疊盤、結算盤列的金盤都是黏土圖，並填滿原本的盤框", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    for (let n = 1; n <= 2; n++) {
      await serveOrder(page, n);
      await waitServed(page, n);
    }
    const kitchen = await goldBoxes(page);
    expect(kitchen).toHaveLength(2);
    for (const box of kitchen) {
      expect(box.fillsContainer).toBe(true);
      expect(box.src).toContain("plate-gold.webp");
      expect(box.extras).toBe(0);
      expect(box.width).toBeGreaterThanOrEqual(54);
    }
    for (let n = 3; n <= 5; n++) {
      await serveOrder(page, n);
      await waitServed(page, n);
    }
    const overlay = page.getByTestId("dino-sushi-result");
    await expect(overlay).toBeVisible();
    await settledResult(overlay);
    // 結算底下的廚房還掛著，只量結算層：盤子列 5 個（提示章沒有，因為五盤都一次做對）
    const result = await goldBoxes(overlay);
    expect(result).toHaveLength(5);
    for (const box of result) {
      expect(box.fillsContainer).toBe(true);
      expect(box.src).toContain("plate-gold.webp");
      expect(box.extras).toBe(0);
    }
  });

  test("提示章的金盤只換色：沒有光澤也沒有星星", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/dino-sushi");
    await finishRound(page, { retrySecond: true });
    const hint = page.getByRole("list", { name: "還能多拿星星" }).locator("[data-gold-plate]");
    await expect(hint).toHaveCount(1);
    await expect(hint.locator("[data-gold-shine], [data-gold-star]")).toHaveCount(0);
  });

  test("金盤沒有程式光澤或星星可播", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    await serveOrder(page, 1);
    await waitServed(page, 1);
    const running = await page
      .locator("[data-gold-plate] [data-gold-shine], [data-gold-plate] [data-gold-star]")
      .evaluateAll((els) => els.flatMap((el) => el.getAnimations()).length);
    expect(running).toBe(0);
  });
});
