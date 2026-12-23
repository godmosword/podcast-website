import { expect, test, type Page } from "@playwright/test";
import { pinClassicSushiDay } from "./helpers/dino-sushi";

/** 多多壽司屋廚房（2026-10-16 實玩審 批次 K）：選飯的皿、「多多吃飽了」、朋友收餐、圓蓋獎品、桌機泡泡。 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __dinoSushiSeed?: number }).__dinoSushiSeed = 7;
  });
  await pinClassicSushiDay(page);
});

async function order(page: Page, n: number) {
  const label = await page.getByRole("img", { name: new RegExp(`^第 ${n} 單`) }).getAttribute("aria-label");
  const [base, ...toppings] = label!.split("想吃：")[1]!.split("、");
  return { base: base!, toppings };
}

async function serve(page: Page, n: number, opts: { skipLast?: boolean } = {}) {
  const { base, toppings } = await order(page, n);
  await page.getByRole("button", { name: `選${base}`, exact: true }).click();
  for (const t of opts.skipLast ? toppings.slice(0, -1) : toppings) await page.getByRole("button", { name: `加${t}`, exact: true }).click();
  await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
}

async function waitServed(page: Page, n: number) {
  await expect(page.getByRole("img", { name: `吃完 ${n} 盤` })).toBeVisible();
  await expect(page.getByRole("img", { name: new RegExp(`^第 ${n + 1} 單`) })).toBeVisible();
}

for (const vp of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 430, height: 739 },
  { width: 430, height: 932 },
]) {
  test(`${vp.width}×${vp.height}：選飯的皿長高但停在「給多多吃」上緣之前`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    const plates = await Promise.all(
      ["選握壽司", "選軍艦", "選手捲"].map(async (name) => (await page.getByRole("button", { name }).boundingBox())!),
    );
    await page.getByRole("button", { name: "選握壽司" }).click();
    const serveBtn = (await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).boundingBox())!;
    // 2026-11-08 起矮手機（≤780 高）的砧板收成兩列、皿變矮，讓舞台變大
    const minPlate = vp.height <= 780 ? 64 : 96;
    for (const p of plates) {
      expect(p.height).toBeGreaterThanOrEqual(minPlate);
      expect(p.height).toBeLessThanOrEqual(168.5);
      expect(serveBtn.y - (p.y + p.height), "皿下緣到給多多吃至少 8px").toBeGreaterThanOrEqual(7.5);
    }
  });
}

test("自由做「多多吃飽了」是實心綠鈕，跟多多的字卡長得不一樣；鍵盤按得到", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "自由做" }).click();
  const full = page.getByRole("button", { name: "多多吃飽了" });
  await expect(full).toHaveCount(0);
  await page.getByRole("button", { name: "選握壽司" }).click();
  await page.getByRole("group", { name: "壽司料" }).getByRole("button").first().click();
  await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).click();
  const caption = page.getByTestId("dino-sushi").locator("p[data-mood]");
  await expect(caption).toBeVisible();
  expect(await caption.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgb(63, 127, 42)");
  await expect(page.getByRole("img", { name: "吃完 1 盤" })).toBeVisible();
  await expect(full).toBeVisible();
  expect(await full.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(63, 127, 42)");
  await expect(full).toBeEnabled();
  await full.focus();
  await expect(full).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("dino-sushi-result")).toBeVisible();
});

test("砧板角標只在提示時出現：選錯飯有換飯、料位滿了還缺料有放回去；點在角標上就是點那顆", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  const board = page.getByRole("region", { name: "砧板" });
  const prep = board.locator('[data-role="prep-sushi"]');
  const swap = prep.locator('[data-badge="swap"]');
  const back = board.locator('[data-badge="remove"]');

  // 找一單要兩樣以上的料（前面的照單送掉）
  let n = 1;
  let wanted = await order(page, n);
  while (wanted.toppings.length < 2 && n < 5) {
    await serve(page, n);
    await waitServed(page, n);
    n += 1;
    wanted = await order(page, n);
  }
  expect(wanted.toppings.length, "固定 seed 裡要有兩樣料的單").toBeGreaterThanOrEqual(2);

  // 選錯飯：成品亮、換飯角標出現；點角標（在盤子右上）就打開選飯
  const wrong = ["握壽司", "軍艦", "手捲"].find((b) => b !== wanted.base)!;
  await page.getByRole("button", { name: `選${wrong}`, exact: true }).click();
  await expect(prep).toHaveAttribute("data-hint", "true");
  await expect(swap).toBeVisible();
  await swap.click();
  await page.getByRole("button", { name: `選${wanted.base}`, exact: true }).click();
  await expect(swap, "飯對了：角標收起").toHaveCount(0);
  await expect(back, "平常料位沒有角標").toHaveCount(0);

  // 先放一樣要的，再放兩樣不要的：料位滿了還缺料，提示「先拿掉多的那層」
  // 托盤由訂單決定（PR-C），多的料從這一輪托盤上實際有的挑
  const trayLabels = (await page.getByRole("group", { name: "壽司料" }).getByRole("button").evaluateAll((els) =>
    els.map((el) => (el.getAttribute("aria-label") ?? "").replace(/^加/, "")),
  )) as string[];
  const extras = trayLabels.filter((t) => t !== "芥末" && !wanted.toppings.includes(t));
  await page.getByRole("button", { name: `加${wanted.toppings[0]}`, exact: true }).click();
  await page.getByRole("button", { name: `加${extras[0]}`, exact: true }).click();
  await page.getByRole("button", { name: `加${extras[1]}`, exact: true }).click();
  await expect(back).toHaveCount(1);
  const hinted = board.locator('[data-hint="true"]:has([data-badge="remove"])');
  await expect(hinted).toHaveAttribute("aria-label", `拿掉${extras[0]}`);
  // 料位是正圓、角標在右上圓外：點角標也要拿掉那一層
  await back.click();
  await expect(board.getByRole("button", { name: `拿掉${extras[0]}` })).toHaveCount(0);
});

test("送出鈕寫的是現在這一位客人；自由做寫給多多吃；托盤沒有草莓、布丁", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  for (let n = 1; n <= 2; n++) {
    const label = (await page.getByRole("img", { name: new RegExp(`^第 ${n} 單`) }).getAttribute("aria-label"))!;
    const guest = label.match(/([^，、：。\s]+)想吃：/)![1]!;
    const [base, ...toppings] = label.split("想吃：")[1]!.split("、");
    await page.getByRole("button", { name: `選${base}`, exact: true }).click();
    for (const t of toppings) await page.getByRole("button", { name: `加${t}`, exact: true }).click();
    await expect(page.getByRole("button", { name: `送給${guest}` })).toBeVisible();
    await expect(page.getByRole("button", { name: "給多多吃" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^加(草莓|布丁)$/ })).toHaveCount(0);
    await page.getByRole("button", { name: `送給${guest}` }).click();
    await waitServed(page, n);
  }
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "自由做" }).click();
  await page.getByRole("button", { name: "選握壽司" }).click();
  await expect(page.getByRole("button", { name: "給多多吃" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^送給/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^加(草莓|布丁)$/ })).toHaveCount(0);
});

test("做對一單：客人咬下去那一拍出現謝謝、多多不出字卡；只送飯不出現", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  const game = page.getByTestId("dino-sushi");
  const thanks = game.locator("p[data-customer]");
  await serve(page, 1);
  await expect(thanks).toBeVisible();
  await expect(game.locator("[data-customer-seat][data-mood]")).toBeVisible();
  await expect(game.locator("p[data-mood]"), "客人吃的時候多多不出字卡").toHaveCount(0);
  await waitServed(page, 1);
  // 下一位入座就收起，不蓋住下一位朋友（2026-11-08 起多多不念字卡，朋友的謝謝在咬下去那一拍就念）
  await expect(thanks).toHaveCount(0);
  // 第 2 單只放飯：多多不吃，沒有謝謝
  await serve(page, 2, { skipLast: true });
  await expect(game.locator('p[data-mood="look"]')).toBeVisible();
  await expect(thanks).toHaveCount(0);
});

test("關掉「念出來」也看得到朋友的謝謝；讀屏宣告接著念謝謝", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await page.getByRole("button", { name: "遊戲設定" }).click();
  await page.getByRole("checkbox", { name: /念出來/ }).uncheck();
  await page.getByRole("button", { name: "完成" }).click();
  await serve(page, 1);
  const thanks = page.getByTestId("dino-sushi").locator("p[data-customer]");
  await expect(thanks).toBeVisible();
  const line = (await thanks.textContent())!;
  await expect(page.getByTestId("dino-sushi").locator('[aria-live="polite"]')).toContainText(line);
});

test("送完第 3 盤：圓蓋獎品在舞台裡彈出來、不帶「新」，播完收起；暫停時停住", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  for (let n = 1; n <= 2; n++) {
    await serve(page, n);
    await waitServed(page, n);
  }
  await serve(page, 3);
  const pop = page.locator("[data-dome-pop]");
  await expect(pop).toBeVisible();
  const inside = await pop.evaluate((el) => {
    const stage = el.closest("section")!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { inStage: r.left >= stage.left && r.right <= stage.right && r.top >= stage.top, text: el.textContent };
  });
  expect(inside.inStage).toBe(true);
  expect(inside.text).not.toContain("新");
  await page.getByRole("button", { name: "暫停遊戲" }).click();
  await page.waitForTimeout(2500);
  await expect(pop).toBeVisible();
  await page.getByRole("button", { name: "繼續遊戲" }).click();
  await expect(pop).toHaveCount(0, { timeout: 4000 });
});

test("844×390：點餐圖至少 40px，托盤底邊在視窗內", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  // 泡泡進場是 scale，量太早會把格子量小。
  await page.waitForFunction(() => {
    const el = document.querySelector("[class*='bubbleWrap']");
    return !!el && el.getAnimations().every((anim) => anim.playState === "finished");
  });
  const geo = await page.evaluate(() => {
    const cells = [...document.querySelectorAll("[data-order-items] > *")].map((el) => el.getBoundingClientRect().width);
    const trays = [...document.querySelectorAll("button")].filter((button) =>
      (button.getAttribute("aria-label") ?? "").startsWith("加"),
    );
    const bottoms = trays.map((el) => el.getBoundingClientRect().bottom);
    return { cells, trayBottom: Math.max(0, ...bottoms), vh: window.innerHeight };
  });
  expect(geo.cells.length).toBeGreaterThan(0);
  for (const width of geo.cells) expect(width).toBeGreaterThanOrEqual(40);
  expect(geo.trayBottom).toBeLessThanOrEqual(geo.vh + 0.5);
});

test("1280：點餐泡泡的格子跟著舞台放大（≥44px），泡泡不出舞台", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  for (let n = 1; n <= 4; n++) {
    await serve(page, n);
    await waitServed(page, n);
  }
  const geo = await page.getByRole("img", { name: /^第 5 單/ }).evaluate((bubble) => {
    const stage = bubble.closest("section")!.getBoundingClientRect();
    const b = bubble.getBoundingClientRect();
    const cells = [...bubble.querySelector("[data-order-items]")!.children].map((c) => c.getBoundingClientRect().width);
    return { cells, inStage: b.left >= stage.left - 1 && b.right <= stage.right + 1 };
  });
  expect(geo.cells).toHaveLength(4);
  for (const w of geo.cells) expect(w).toBeGreaterThanOrEqual(44);
  expect(geo.inStage).toBe(true);
});

/** 排隊與座位都是看的：量框，確認不壓到多多、疊盤，也不把點擊吃掉。 */
async function layout(page: Page) {
  return page.evaluate(() => {
    const rect = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const area = (a: { x: number; y: number; w: number; h: number } | null, b: typeof a) => {
      if (!a || !b) return 0;
      const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      return x * y;
    };
    const stage = document.querySelector("section[aria-label='多多']");
    const queue = document.querySelector("[data-customer-queue]");
    const items = [...document.querySelectorAll("[data-customer-queue] li")].map((el) => ({
      state: el.getAttribute("data-state"),
      id: el.getAttribute("data-customer"),
      w: el.getBoundingClientRect().width,
      hasCheck: el.querySelector("svg") !== null,
    }));
    const now = document.querySelector("[data-customer-queue] li[data-state='next']");
    const bubble = document.querySelector("[role='img'][data-customer]");
    const badge = document.querySelector("[class*='replayBadge']");
    /* 2026-11-08 起泡泡裡沒有頭像，客人整單坐在櫃台：faceW 量座位上的客人 */
    const face = document.querySelector("[data-customer-seat]");
    const seat = document.querySelector("[data-customer-seat]");
    const duo = document.querySelector("[data-face]");
    const plates = document.querySelector("[class*='plates']");
    const stageR = rect(stage);
    const headerBtns = [...document.querySelectorAll("[class*='playHeader'] button")].map((el) => rect(el));
    const bubbleR = rect(bubble);
    const inside = (r: { x: number; y: number; w: number; h: number } | null) =>
      !!r &&
      !!stageR &&
      r.x >= stageR.x - 1 &&
      r.y >= stageR.y - 1 &&
      r.x + r.w <= stageR.x + stageR.w + 1 &&
      r.y + r.h <= stageR.y + stageR.h + 1;
    const hit = (el: Element | null) => {
      if (!el) return "";
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 24));
      return top?.getAttribute("aria-label") || top?.tagName || "";
    };
    const serve = [...document.querySelectorAll("button")].find((b) => /送給|給多多吃/.test(b.textContent || "")) ?? null;
    const replay = document.querySelector("button[aria-label='再聽一次']");
    return {
      queueHidden: queue?.getAttribute("aria-hidden") ?? "",
      queuePE: queue ? getComputedStyle(queue).pointerEvents : "",
      queueButtons: queue?.querySelectorAll("button").length ?? 0,
      items,
      nowW: now ? now.getBoundingClientRect().width : 0,
      minWait: Math.min(...items.filter((item) => item.state === "wait").map((item) => item.w), Infinity),
      /* 打勾會伸出約 3px，連這個邊一起留在舞台和視窗裡 */
      ringIn: [...document.querySelectorAll("[data-customer-queue] li")].every((el) => {
        const b = el.getBoundingClientRect();
        const box = { x: b.x - 3, y: b.y - 3, w: b.width + 6, h: b.height + 6 };
        return (
          inside(box) &&
          box.y >= -0.5 &&
          box.x >= -0.5 &&
          box.y + box.h <= window.innerHeight + 0.5 &&
          box.x + box.w <= window.innerWidth + 0.5
        );
      }),
      faceW: face ? face.getBoundingClientRect().width : 0,
      duoH: duo ? duo.getBoundingClientRect().height : 0,
      seatH: seat ? seat.getBoundingClientRect().height : 0,
      seatId: seat?.getAttribute("data-customer") ?? "",
      bubbleId: bubble?.getAttribute("data-customer") ?? "",
      seatPE: seat ? getComputedStyle(seat).pointerEvents : "",
      nowVsDuo: area(rect(now), rect(duo)),
      queueVsDuo: area(rect(queue), rect(duo)),
      queueVsBubble: area(rect(queue), bubbleR),
      queueVsBadge: area(rect(queue), rect(badge)),
      queueVsHeader: headerBtns.reduce((sum, btn) => sum + area(rect(queue), btn), 0),
      seatVsDuo: area(rect(seat), rect(duo)),
      seatVsPlates: area(rect(seat), rect(plates)),
      bubbleVsPlates: area(bubbleR, rect(plates)),
      queueInside: inside(rect(queue)),
      bubbleInside: bubble ? inside(bubbleR) : true,
      seatInside: seat ? inside(rect(seat)) : true,
      replayHit: hit(replay),
      serveHit: hit(serve),
    };
  });
}

for (const vp of [
  { width: 390, height: 844, now: 72, wait: 46, face: 48 },
  { width: 320, height: 568, now: 46, wait: 34, face: 36 },
  { width: 393, height: 659, now: 50, wait: 36, face: 36 },
  { width: 375, height: 553, now: 50, wait: 36, face: 36 },
  { width: 393, height: 720, now: 50, wait: 36, face: 36 },
  { width: 430, height: 739, now: 50, wait: 36, face: 36 },
  { width: 844, height: 390, now: 88, wait: 56, face: 40 },
  { width: 667, height: 375, now: 54, wait: 34, face: 40 },
  { width: 568, height: 320, now: 50, wait: 36, face: 36 },
]) {
  test(`${vp.width}×${vp.height}：門口排隊與吃的時候的座位不搶點、不壓多多`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    const queue = page.locator("[data-customer-queue]");
    await expect(queue).toBeVisible();
    await expect(queue.locator("li")).toHaveCount(4);
    await page.evaluate(() => window.scrollTo(0, 0));
    // 泡泡進場是 340ms 的 scale、客人 300ms 滑進座位。量太早會量小，小喇叭也還在往上落到排隊旁邊。
    await expect.poll(async () => (await layout(page)).faceW, { timeout: 2000 }).toBeGreaterThanOrEqual(vp.face);
    await page.waitForFunction(() => {
      const el = document.querySelector("[class*='bubbleWrap']");
      return !!el && el.getAnimations().every((anim) => anim.playState === "finished");
    });
    const ordering = await layout(page);
    expect(ordering.queueHidden).toBe("true");
    expect(ordering.queuePE).toBe("none");
    expect(ordering.queueButtons).toBe(0);
    expect(ordering.items[0]?.state).toBe("next");
    expect(ordering.items.slice(1).every((item) => item.state === "wait")).toBe(true);
    expect(ordering.items.map((item) => item.id)).not.toContain(ordering.bubbleId);
    expect(ordering.nowW).toBeGreaterThanOrEqual(vp.now);
    expect(ordering.minWait).toBeGreaterThanOrEqual(vp.wait);
    expect(ordering.minWait).toBeLessThan(ordering.nowW);
    expect(ordering.faceW).toBeGreaterThanOrEqual(vp.face);
    expect(ordering.ringIn).toBe(true);
    expect(ordering.nowVsDuo).toBe(0);
    expect(ordering.queueVsDuo).toBe(0);
    expect(ordering.queueVsBubble).toBe(0);
    expect(ordering.queueVsBadge).toBe(0);
    expect(ordering.queueVsHeader).toBe(0);
    expect(ordering.bubbleVsPlates).toBe(0);
    expect(ordering.queueInside).toBe(true);
    expect(ordering.bubbleInside).toBe(true);
    expect(ordering.replayHit).toBe("再聽一次");

    await serve(page, 1);
    await expect(page.locator("[data-customer-seat]")).toBeVisible();
    await expect(page.getByRole("img", { name: /^第 1 單/ })).toHaveCount(0);
    await page.getByRole("button", { name: "暫停遊戲" }).click();
    // 568×320 一屏放不下送出鈕，要先捲到它，才量得到有沒有被別的東西蓋住。
    await page.getByRole("button", { name: /^(送給.+|給多多吃)$/ }).scrollIntoViewIfNeeded();
    const eating = await layout(page);
    expect(eating.seatPE).toBe("none");
    expect(eating.seatVsDuo).toBe(0);
    expect(eating.seatVsPlates).toBe(0);
    expect(eating.seatH).toBeGreaterThanOrEqual(eating.duoH * 0.5);
    expect(eating.seatInside).toBe(true);
    expect(eating.nowVsDuo).toBe(0);
    expect(eating.seatId).toBe(ordering.bubbleId);
    expect(eating.items.map((item) => item.id)).toEqual(ordering.items.map((item) => item.id));
    expect(eating.items.map((item) => item.id)).not.toContain(eating.seatId);
    expect(eating.serveHit).not.toBe("");
    expect(eating.serveHit).not.toContain("排隊");
    const serveBtn = page.getByRole("button", { name: /^(送給.+|給多多吃)$/ });
    const serveBox = (await serveBtn.boundingBox())!;
    const top = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest("button")?.textContent ?? "",
      { x: serveBox.x + serveBox.width / 2, y: serveBox.y + 24 },
    );
    expect(top).toMatch(/送給|給多多吃/);

    await page.getByRole("button", { name: "繼續遊戲" }).click();
    await waitServed(page, 1);
    const next = await layout(page);
    expect(next.items).toHaveLength(3);
    expect(next.items[0]?.state).toBe("next");
    expect(next.items.every((item) => item.state !== "done" && !item.hasCheck)).toBe(true);
    expect(next.items.map((item) => item.id)).not.toContain(eating.seatId);
    expect(next.items.map((item) => item.id)).not.toContain(next.bubbleId);
    expect(next.bubbleInside).toBe(true);
    expect(next.bubbleVsPlates).toBe(0);
  });
}

test("自由做沒有排隊，也沒有客人座位", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "自由做" }).click();
  await expect(page.getByRole("button", { name: "選握壽司" })).toBeVisible();
  await expect(page.locator("[data-customer-queue]")).toHaveCount(0);
  await expect(page.locator("[data-customer-seat]")).toHaveCount(0);
});

test("減少動態時，座位上的愛心不跳", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await serve(page, 1);
  // 減少動態時愛心只在 0.3–0.8 秒出現，分兩次查會撲空：出現的那一刻就一起讀動畫名稱
  const name = await page.waitForFunction(() => {
    const heart = document.querySelector("[data-customer-seat] svg");
    return heart ? getComputedStyle(heart).animationName : null;
  });
  expect(await name.jsonValue()).toBe("none");
});

for (const vp of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
]) {
  test(`${vp.width}×${vp.height}：第 5 單泡泡仍在舞台內、不壓疊盤`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    for (let n = 1; n <= 4; n++) {
      await serve(page, n);
      await waitServed(page, n);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await layout(page)).faceW, { timeout: 2000 }).toBeGreaterThanOrEqual(36);
    const geo = await layout(page);
    expect(geo.items).toHaveLength(0);
    expect(geo.bubbleId).not.toBe("");
    expect(geo.items.map((item) => item.id)).not.toContain(geo.bubbleId);
    expect(geo.bubbleInside).toBe(true);
    await serve(page, 5);
    await expect(page.locator("[data-customer-seat]")).toBeVisible();
    await page.getByRole("button", { name: "暫停遊戲" }).click();
    const eating = await layout(page);
    expect(eating.seatId).toBe(geo.bubbleId);
    expect(eating.items.map((item) => item.id)).not.toContain(eating.seatId);
    expect(geo.bubbleVsPlates).toBe(0);
    expect(geo.faceW).toBeGreaterThanOrEqual(36);
  });
}

/** 很矮的直向（iPhone SE 的 Safari）放不下整個廚房：選完飯把托盤捲進來，但不捲過點餐泡泡。 */
for (const { vp, reduced, scrolls } of [
  { vp: { width: 320, height: 568 }, reduced: false, scrolls: true },
  { vp: { width: 375, height: 553 }, reduced: false, scrolls: true },
  { vp: { width: 375, height: 553 }, reduced: true, scrolls: true },
  { vp: { width: 390, height: 844 }, reduced: false, scrolls: false },
]) {
  test(`${vp.width}×${vp.height}${reduced ? "（減少動態）" : ""}：選完飯${scrolls ? "托盤捲進畫面、泡泡留在抬頭下" : "不捲動"}`, async ({ page }) => {
    await page.setViewportSize(vp);
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    const bubble = page.getByRole("img", { name: /^第 1 單/ });
    await expect(bubble).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: "選握壽司" }).click();
    const tray = page.getByRole("group", { name: "壽司料" }).getByRole("button");
    if (!scrolls) {
      await page.waitForTimeout(1000);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      return;
    }
    // 2026-11-08 起矮手機的砧板收成兩列，托盤可能本來就在畫面裡；捲不捲都行，停下來後要看得到。
    // 平滑捲動停下來再量：連續 300ms 位置不變
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const ys: number[] = [];
          for (let i = 0; i < 4; i++) {
            ys.push(window.scrollY);
            await new Promise((r) => setTimeout(r, 100));
          }
          return ys.every((y) => y === ys[0]);
        }),
      )
      .toBe(true);
    const headerBottom = await page.locator("header:has(#game-play-title)").evaluate((el) => el.getBoundingClientRect().bottom);
    const bubbleBox = (await bubble.boundingBox())!;
    expect(bubbleBox.y, "泡泡整個在抬頭下面").toBeGreaterThanOrEqual(headerBottom - 0.5);
    expect(bubbleBox.y + bubbleBox.height, "泡泡底也在畫面內").toBeLessThanOrEqual(vp.height);
    const first = (await tray.first().boundingBox())!;
    const last = (await tray.last().boundingBox())!;
    expect(first.y + first.height, "托盤第一列整列看得到").toBeLessThanOrEqual(vp.height);
    expect(vp.height - last.y, "第二列至少露出 40px，按得到").toBeGreaterThanOrEqual(40);
  });
}

test("375×553：選完飯馬上按暫停，托盤不往下捲", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await expect(page.getByRole("img", { name: /^第 1 單/ })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "選握壽司" }).click();
  await page.getByRole("button", { name: "暫停遊戲" }).click();
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

for (const vp of [
  { width: 320, height: 568, duo: 90 },
  { width: 375, height: 553, duo: 100 },
  { width: 393, height: 659, duo: 110 },
  { width: 390, height: 664, duo: 110 },
  { width: 393, height: 720, duo: 110 },
  { width: 414, height: 736, duo: 110 },
  { width: 430, height: 739, duo: 110 },
]) {
  /* 2026-11-08 起矮手機砧板收兩列、舞台變高：舞台 ≤240 時排隊站在多多右邊，更高時排隊回到上排。兩種都不能壓到多多。 */
  test(`${vp.width}×${vp.height}：瀏覽器裡的一般手機，點餐時多多至少 ${vp.duo}px，排隊不壓多多`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    await expect(page.getByRole("img", { name: /^第 1 單/ })).toBeVisible();
    const measured = await page.evaluate(() => {
      const duo = [...document.querySelectorAll<HTMLImageElement>('[data-testid="dino-sushi"] img')]
        .filter((img) => img.src.includes("duoduo"))
        .map((img) => img.getBoundingClientRect())
        .sort((a, b) => b.width - a.width)[0]!;
      const queue = document.querySelector("[data-customer-queue]")!.getBoundingClientRect();
      const frame = document.querySelector("[data-face]")!.getBoundingClientRect();
      return { width: duo.width, frameRight: frame.right, frameTop: frame.top, queueLeft: queue.left, queueBottom: queue.bottom };
    });
    expect(measured.width).toBeGreaterThanOrEqual(vp.duo);
    const clear = measured.queueLeft >= measured.frameRight - 0.5 || measured.queueBottom <= measured.frameTop + 0.5;
    expect(clear, `排隊在多多右邊或上面：${JSON.stringify(measured)}`).toBe(true);
  });
}

/*
 * 舞台 >240px 或左欄太窄（568×320、667×375）的版面不走矮舞台規則，多多大小固定。
 * 2026-11-08 重量：客人改成多多的八成寬（以前六成四），直向多多讓出一點（844×390 不變）；
 * 桌面改上下版面、排隊站到門口，多多不用讓排隊帶，變大到 228。
 * 2026-12-22 重量：窄手機抬頭第二行的標題拉開 12px，舞台矮一點，390×844 的多多跟著到 127.5。
 */
for (const vp of [
  { width: 390, height: 844, duo: 127.5 },
  { width: 414, height: 896, duo: 141.3 },
  { width: 844, height: 390, duo: 157.2 },
  { width: 667, height: 375, duo: 91.1 },
  { width: 568, height: 320, duo: 64 },
  { width: 1280, height: 800, duo: 228 },
]) {
  test(`${vp.width}×${vp.height}：高舞台與窄左欄的多多大小不變`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    await expect(page.getByRole("img", { name: /^第 1 單/ })).toBeVisible();
    // 字型載完前抬頭高度不同，舞台跟著差幾 px：等字型、等兩個畫格再量（以前 149.6／157.2 來回跳就是這個）
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const width = await page.locator("[data-face]").first().evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.abs(width - vp.duo), `多多圖框 ${width}`).toBeLessThanOrEqual(1);
  });
}

function overlapArea(a: DOMRect | null, b: DOMRect | null) {
  if (!a || !b) return 0;
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

for (const vp of [
  { width: 393, height: 659 },
  { width: 375, height: 553 },
  { width: 320, height: 568 },
]) {
  test(`${vp.width}×${vp.height}：客人吃的時候，謝謝不蓋住客人、多多不出字卡（每一單）`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
    for (let n = 1; n <= 4; n++) {
      await serve(page, n);
      // 吃到的那一拍：客人座位標上表情
      await expect(page.locator("[data-customer-seat][data-mood]")).toBeVisible();
      await expect(page.getByTestId("dino-sushi").locator("p[data-mood]"), "客人吃的時候多多不出字卡").toHaveCount(0);
      await page.waitForTimeout(350);
      const boxes = await page.evaluate(() => {
        const box = (selector: string) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        };
        return { seat: box("[data-customer-seat]"), caption: box("p[data-mood]"), thanks: box("p[data-customer]") };
      });
      expect(boxes.seat, `第 ${n} 單客人還坐著`).not.toBeNull();
      expect(overlapArea(boxes.caption as DOMRect, boxes.seat as DOMRect), `第 ${n} 單字卡`).toBe(0);
      expect(overlapArea(boxes.thanks as DOMRect, boxes.seat as DOMRect), `第 ${n} 單謝謝`).toBe(0);
      await waitServed(page, n);
    }
  });
}

test("430×739：舞台 192 缺料時字卡還在，不蓋多多也不蓋疊盤", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 739 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await serve(page, 1, { skipLast: true });
  const caption = page.getByTestId("dino-sushi").locator("p[data-mood='look']");
  await expect(caption).toBeVisible();
  await page.waitForTimeout(350);
  const boxes = await page.evaluate(() => {
    const box = (selector: string) => {
      const r = document.querySelector(selector)!.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    return { caption: box("p[data-mood]"), duo: box("[data-face]") };
  });
  expect(overlapArea(boxes.caption as DOMRect, boxes.duo as DOMRect)).toBe(0);
});

test("393×659：砧板收成兩列後舞台夠高，謝謝出得來、在舞台裡，座位上還是那位朋友", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 659 });
  await page.goto("/games/dino-sushi");
  await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
  await serve(page, 1);
  await expect(page.locator("[data-customer-seat][data-mood]")).toBeVisible();
  const thanks = page.locator("p[data-customer]");
  await expect(thanks).toBeVisible();
  const inStage = await thanks.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const stage = el.closest("section")!.getBoundingClientRect();
    return r.top >= stage.top - 1 && r.bottom <= stage.bottom + 1 && r.left >= stage.left - 1 && r.right <= stage.right + 1;
  });
  expect(inStage).toBe(true);
});

test.describe("短手機的捲動（真的用手指點，不靠 Playwright 自動捲動）", () => {
  test.use({ hasTouch: true });

  async function fingerTap(page: Page, name: string | RegExp) {
    const box = (await page.getByRole("button", { name }).boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  }

  async function settledScroll(page: Page) {
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const ys: number[] = [];
          for (let i = 0; i < 4; i++) {
            ys.push(window.scrollY);
            await new Promise((r) => setTimeout(r, 100));
          }
          return ys.every((y) => y === ys[0]);
        }),
      )
      .toBe(true);
    return page.evaluate(() => window.scrollY);
  }

  function headVsHeader(page: Page, selector = "[data-face]") {
    return page.evaluate((sel) => {
      const frame = document.querySelector(sel)!.getBoundingClientRect();
      const header = document.querySelector("header:has(#game-play-title)")!.getBoundingClientRect();
      return { head: frame.top + frame.height * 0.1, header: header.bottom };
    }, selector);
  }

  for (const vp of [
    { width: 375, height: 553 },
    { width: 320, height: 568 },
    { width: 393, height: 659 },
  ]) {
    test(`${vp.width}×${vp.height}：客人咬下去時，客人的臉不被抬頭蓋住`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto("/games/dino-sushi");
      await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
      const { base, toppings } = await order(page, 1);
      await fingerTap(page, `選${base}`);
      await page.waitForTimeout(500);
      await settledScroll(page);
      for (const t of toppings) await fingerTap(page, `加${t}`);
      await fingerTap(page, /^(送給.+|給多多吃)$/);
      await page.waitForFunction(() => document.querySelector("[class*='lanePlate'][data-phase='eat']") !== null);
      const open = await headVsHeader(page, "[data-customer-seat]");
      expect(open.head, `咬下去那一刻客人頭頂 ${open.head}、抬頭底 ${open.header}`).toBeGreaterThanOrEqual(open.header - 8);
    });

    test(`${vp.width}×${vp.height}：缺料多多不吃，畫面不捲走，托盤還在`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto("/games/dino-sushi");
      await page.getByRole("button", { name: "開始幫多多做壽司" }).click();
      const { base, toppings } = await order(page, 1);
      await fingerTap(page, `選${base}`);
      await page.waitForTimeout(500);
      const before = await settledScroll(page);
      await fingerTap(page, /^(送給.+|給多多吃)$/);
      await expect(page.getByTestId("dino-sushi").locator("p[data-mood='look']")).toBeAttached();
      expect(await settledScroll(page)).toBe(before);
      await expect(page.getByRole("button", { name: `加${toppings[0]}`, exact: true })).toBeInViewport();
    });
  }

  test("375×553：選完飯馬上送出，托盤下捲取消，不會在吃的時候把多多捲走", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 553 });
    await page.goto("/games/dino-sushi");
    await page.getByRole("button", { name: "自由做" }).click();
    await fingerTap(page, "選握壽司");
    await fingerTap(page, /^(送給.+|給多多吃)$/);
    // 自由做仍是多多吃：張嘴那一段的 phase 是 eat
    await page.waitForFunction(() => document.querySelector("[class*='servingPlate'][data-phase='eat']") !== null);
    const open = await headVsHeader(page);
    expect(open.head, "張嘴那一刻").toBeGreaterThanOrEqual(open.header - 8);
    const scrollAtOpen = await page.evaluate(() => window.scrollY);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY), "吃的時候沒有往下捲").toBeLessThanOrEqual(scrollAtOpen);
  });
});
