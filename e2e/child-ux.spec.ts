import { expect, test } from "@playwright/test";
import { getStories } from "../data/content";
import { bringCardIntoView, expectBackAtCard, storyLink } from "./story-return";
import { expectTouchTarget } from "./touch-target";

/**
 * UX-P1-5：補齊播放頁的觸控回歸（原本的 `/for-parents` 工具卡已隨頁面移除）。
 * 進度條（UX-P1-4，2026-10-26）：觸控區 44px、控制點放大，見下方「進度條」那一則。
 */
const PHONE = { width: 390, height: 844 };

test.describe("UX-P1-5 播放頁觸控", () => {
  test.use({
    viewport: PHONE,
    isMobile: true,
    hasTouch: true,
  });

  test("播放頁關閉／播放／跳轉鍵 ≥44px", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    const play = page.getByRole("button", { name: /^(播放|暫停)$/ });
    await expect(play).toBeVisible({ timeout: 10_000 });

    await expectTouchTarget(page.getByRole("link", { name: "關閉" }), "關閉");
    await expectTouchTarget(play, "播放／暫停");
    await expectTouchTarget(
      page.getByRole("button", { name: "上一張插圖" }),
      "上一張插圖",
    );
    await expectTouchTarget(
      page.getByRole("button", { name: "下一張插圖" }),
      "下一張插圖",
    );
    await expectTouchTarget(page.getByRole("button", { name: "停止" }), "停止");
    await expectTouchTarget(
      page.getByRole("button", { name: /字幕/ }).first(),
      "字幕",
    );
  });

  test("進度條觸控區 ≥44px、控制點 ≥28px，控制列順序不變", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    const seek = page.getByRole("slider");
    await expect(seek).toBeVisible({ timeout: 10_000 });
    const box = (await seek.boundingBox())!;
    expect(box.height, "進度條觸控區").toBeGreaterThanOrEqual(44);
    const thumb = await seek.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--seek-thumb")));
    expect(thumb, "控制點直徑").toBeGreaterThanOrEqual(28);
    const order = await page.locator("button").evaluateAll((els) =>
      els
        .map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "")
        .filter((name) => ["重複播放", "上一張插圖", "播放", "暫停", "下一張插圖", "停止"].some((n) => name.startsWith(n))),
    );
    expect(order.filter((n) => !n.startsWith("重複"))).toEqual(["上一張插圖", "播放", "下一張插圖", "停止"]);
  });

  test("播放器方向鍵不攔截互動控制，頁面區域仍可跳轉", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    const audio = page.locator("audio");
    await audio.evaluate((el) => {
      const media = el as HTMLAudioElement;
      media.pause();
      media.currentTime = 0;
    });

    const play = page.getByRole("button", { name: "播放", exact: true });
    await play.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime)).toBe(0);

    const close = page.getByRole("link", { name: "關閉" });
    await close.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime)).toBe(0);

    const stage = audio.locator("xpath=following-sibling::div[1]");
    await stage.click({ position: { x: 200, y: 300 }, force: true });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime))
      .toBe(20);
  });

  test("快進倒退依插圖換頁，而不是跳 10 秒", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    const audio = page.locator("audio");
    await audio.evaluate((el) => {
      const media = el as HTMLAudioElement;
      media.pause();
      media.currentTime = 0;
    });

    await page.getByRole("button", { name: "下一張插圖" }).click();
    await expect
      .poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime))
      .toBe(20);

    await page.getByRole("button", { name: "下一張插圖" }).click();
    await expect
      .poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime))
      .toBeCloseTo(42.4, 1);

    await page.getByRole("button", { name: "上一張插圖" }).click();
    await expect
      .poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime))
      .toBe(20);
  });

  test("關閉字幕後，音檔時間仍會換插圖", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    await expect(
      page.getByRole("button", { name: /^(播放|暫停)$/ }),
    ).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "字幕：開" }).click();
    await expect(page.getByRole("button", { name: "字幕：關" })).toBeVisible();

    const audio = page.locator("audio");
    await audio.evaluate(async (el) => {
      const media = el as HTMLAudioElement;
      media.muted = true;
      if (media.readyState < HTMLMediaElement.HAVE_METADATA) {
        await new Promise<void>((resolve, reject) => {
          media.addEventListener("loadedmetadata", () => resolve(), { once: true });
          media.addEventListener("error", () => reject(new Error("audio error")), {
            once: true,
          });
          media.load();
        });
      }
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error("seek timeout")), 10_000);
        media.addEventListener(
          "seeked",
          () => {
            window.clearTimeout(timeout);
            resolve();
          },
          { once: true },
        );
        media.currentTime = 21;
      });
    });

    await expect
      .poll(() => page.locator('[aria-hidden="false"] img').getAttribute("alt"))
      .toMatch(/第 2 頁/);
  });

  test("睡前定時選單支援觸控尺寸、方向鍵、Esc 與提示焦點", async ({ page }) => {
    // 鎖定日間：system + UTC 睡前窗（19–06）會解析成夜晚，提示對話框不會出現。
    await page.addInitScript(() => {
      localStorage.clear();
      localStorage.setItem(
        "cheche:progress",
        JSON.stringify({
          preferences: { theme: "light", nightPromptDismissed: false },
        }),
      );
    });
    await page.goto("/story/ep-3/play");
    const timer = page.getByRole("button", { name: "睡前定時" });
    await timer.click();
    const options = page.getByRole("menuitemradio");
    await expect(options.first()).toHaveCSS("min-height", "44px");
    await options.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(options.nth(1)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(timer).toBeFocused();

    await timer.click();
    await options.first().click();
    const dialog = page.getByRole("dialog", { name: "夜晚模式提示" });
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(page.getByRole("button", { name: "好呀" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "好呀" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(timer).toBeFocused();
  });
});

/**
 * 故事頁「給爸媽：一起聊聊」的觸控目標。
 *
 * 2026-09-02 稽核實測 ShowNotes 的 `<summary>` 只有 298×24（純文字沒撐高）。
 * 這一區預設展開、整頁只出現一次；摘要列與內層的「這集可以聊什麼」都要 ≥44px。
 */
test.describe("故事頁「給爸媽」觸控目標", () => {
  const story = getStories().find((entry) => entry.parentGuide && entry.familyActivity);
  if (!story) throw new Error("需要一集同時有 parentGuide 與 familyActivity");

  for (const width of [360, 375, 390] as const) {
    test(`${width}px：「給爸媽」預設展開且只出現一次，摘要列與家長共讀指引皆 ≥44px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/story/${story.slug}`);

      await expect(page.getByRole("link", { name: "給爸媽：一起聊聊" })).toHaveCount(0);
      await expect(page.getByText("給爸媽：一起聊聊", { exact: true })).toHaveCount(1);

      const details = page.locator("details#co-listen");
      await expect(details).toHaveAttribute("open", "");
      const summary = details.locator("> summary");
      await details.evaluate((el) => el.scrollIntoView({ block: "start" }));
      await expectTouchTarget(summary, "「給爸媽」摘要列");
      const navBox = await page.locator("header").first().boundingBox();
      const summaryBox = await summary.boundingBox();
      expect(summaryBox!.y).toBeGreaterThanOrEqual(navBox!.y + navBox!.height - 1);

      const guide = details.locator("details > summary", { hasText: "這集可以聊什麼" });
      await expectTouchTarget(guide, "家長共讀指引");
    });
  }
});

/**
 * 單圖集（只有封面）：沒有下一張可翻，「上一張」以前會把整集倒回 0:00。
 * 翻頁入口全部拿掉，播放、進度、字幕、重播照常；多圖集（EP3）的行為由上面幾則守。
 */
test.describe("單圖集不翻頁", () => {
  const single = getStories().find((story) => story.pageCount === 1);
  const multi = getStories().find((story) => story.pageCount > 1);
  if (!single || !multi) throw new Error("需要至少一集單圖、一集多圖");

  test.use({ viewport: PHONE, isMobile: true, hasTouch: true });

  test("控制列與畫面兩側都沒有翻頁鈕，方向鍵不會倒回開頭", async ({ page }) => {
    await page.goto(`/story/${single.slug}/play`);
    await expect(page.getByRole("button", { name: /^(播放|暫停)$/ })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("button", { name: "上一張插圖" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "下一張插圖" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "重複播放" })).toBeVisible();
    await expect(page.getByRole("button", { name: "停止" })).toBeVisible();

    // 點畫面翻頁只在字幕關閉時出現：關掉字幕再確認。
    await page.getByRole("button", { name: "字幕：開" }).click();
    await expect(page.getByRole("button", { name: "字幕：關" })).toBeVisible();
    await expect(page.getByRole("button", { name: "上一頁" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "下一頁" })).toHaveCount(0);

    const audio = page.locator("audio");
    await audio.evaluate(async (el) => {
      const media = el as HTMLAudioElement;
      media.muted = true;
      media.pause();
      if (media.readyState < HTMLMediaElement.HAVE_METADATA) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error("單圖集音檔 metadata 逾時")), 10_000);
          media.addEventListener(
            "loadedmetadata",
            () => {
              window.clearTimeout(timeout);
              resolve();
            },
            { once: true },
          );
          media.addEventListener("error", () => reject(new Error("audio error")), { once: true });
          media.load();
        });
      }
      media.currentTime = 30;
    });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => audio.evaluate((el) => Math.round((el as HTMLAudioElement).currentTime)))
      .toBe(30);
  });

  test("單集頁與故事卡標「封面＋字幕」，多圖集不標", async ({ page }) => {
    await page.goto(`/story/${single.slug}`);
    await expect(page.getByText("播放時畫面不會換頁。")).toBeVisible();

    await page.goto(`/story/${multi.slug}`);
    await expect(page.getByText("播放時畫面不會換頁。")).toHaveCount(0);

    await page.goto("/stories");
    const singleCard = page.locator(`a[href="/story/${single.slug}"]`).last();
    const multiCard = page.locator(`a[href="/story/${multi.slug}"]`).last();
    await expect(singleCard.getByText("封面＋字幕", { exact: true })).toBeVisible();
    await expect(multiCard.getByText("封面＋字幕", { exact: true })).toHaveCount(0);
  });
});

/** 320px（iPhone SE 一代級）：控制列五顆鈕不出畫面、頂欄五個入口不重疊，點中心就點到自己。 */
test.describe("320px 窄螢幕", () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });

  async function expectHitsItself(page: import("@playwright/test").Page, name: string) {
    const target = page.getByRole("button", { name, exact: true });
    const box = (await target.boundingBox())!;
    const hit = await page.evaluate(
      ([x, y]) => {
        const el = document.elementFromPoint(x, y)?.closest("button, a");
        return el?.getAttribute("aria-label") ?? el?.textContent?.trim() ?? null;
      },
      [box.x + box.width / 2, box.y + box.height / 2] as const,
    );
    expect(hit, `${name} 中心點`).toBe(name);
  }

  test("多圖集控制列五顆鈕都在畫面內且 ≥44px", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    await expect(page.getByRole("button", { name: /^(播放|暫停)$/ })).toBeVisible({
      timeout: 10_000,
    });
    for (const name of ["重複播放", "上一張插圖", "播放", "下一張插圖", "停止"]) {
      const target = page.getByRole("button", { name, exact: true });
      await expectTouchTarget(target, name);
      const box = (await target.boundingBox())!;
      expect(box.x, `${name} 左緣`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${name} 右緣`).toBeLessThanOrEqual(320);
      await expectHitsItself(page, name);
    }
  });

  test("單圖集保留五格版位：停止不貼在播放旁，主鍵仍比副鈕大一階", async ({ page }) => {
    const single = getStories().find((story) => story.pageCount === 1);
    if (!single) throw new Error("需要至少一集單圖");
    await page.goto(`/story/${single.slug}/play`);
    const play = page.getByRole("button", { name: /^(播放|暫停)$/ });
    await expect(play).toBeVisible({ timeout: 10_000 });
    const playBox = (await play.boundingBox())!;
    const repeatBox = (await page.getByRole("button", { name: "重複播放" }).boundingBox())!;
    const stopBox = (await page.getByRole("button", { name: "停止" }).boundingBox())!;
    expect(playBox.width, "主鍵比副鈕大一階").toBeGreaterThanOrEqual(repeatBox.width * 1.2);
    expect(stopBox.x - (playBox.x + playBox.width), "停止和播放之間留一格").toBeGreaterThanOrEqual(44);
    expect(playBox.x - (repeatBox.x + repeatBox.width), "重複播放和播放之間留一格").toBeGreaterThanOrEqual(44);
  });

  test("頂欄五個入口不重疊、都在畫面內", async ({ page }) => {
    await page.goto("/stories");
    const items = page.locator("header").first().locator("a, button");
    const boxes = (
      await items.evaluateAll((els) =>
        els
          .map((el) => {
            const r = el.getBoundingClientRect();
            const name = el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "";
            return { name, x: r.x, y: r.y, w: r.width, h: r.height };
          })
          .filter((b) => b.w > 0 && b.h > 0 && b.y < 100),
      )
    );
    expect(boxes.length, "頂欄入口數").toBe(5);
    for (const b of boxes) {
      expect(b.x, `${b.name} 左緣`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w, `${b.name} 右緣`).toBeLessThanOrEqual(320);
      // 品牌字標在窄版只剩 36px 寬的車頭圖示（既有設計），其餘連結與選單鈕 ≥44。
      expect(b.w, `${b.name} 寬`).toBeGreaterThanOrEqual(b.name === "車車遊樂園" ? 36 : 44);
      expect(b.h, `${b.name} 高`).toBeGreaterThanOrEqual(44);
    }
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    for (let i = 1; i < sorted.length; i++) {
      expect(
        sorted[i].x,
        `${sorted[i - 1].name} 與 ${sorted[i].name} 不重疊`,
      ).toBeGreaterThanOrEqual(sorted[i - 1].x + sorted[i - 1].w - 0.5);
    }
  });
});

/** 播放完成頁：按「想聊一下」後按鈕會消失，焦點要落在「一起想想看」，不能掉回頁首。 */
test.describe("播放完成頁想聊一下", () => {
  test.use({ viewport: PHONE });

  test("鍵盤按下想聊一下，焦點移到一起想想看", async ({ page }) => {
    await page.goto("/story/ep-3/play");
    await expect(page.getByRole("button", { name: /^(播放|暫停)$/ })).toBeVisible({ timeout: 10_000 });
    await page.locator("audio").evaluate(async (el) => {
      const media = el as HTMLAudioElement;
      media.muted = true;
      if (media.readyState < HTMLMediaElement.HAVE_METADATA) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error("metadata 逾時")), 10_000);
          media.addEventListener("loadedmetadata", () => {
            window.clearTimeout(timeout);
            resolve();
          }, { once: true });
          media.load();
        });
      }
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error("ended 逾時")), 10_000);
        media.addEventListener("ended", () => {
          window.clearTimeout(timeout);
          resolve();
        }, { once: true });
        media.currentTime = Math.max(0, media.duration - 0.2);
        void media.play();
      });
    });
    const toggle = page.getByRole("button", { name: "想聊一下" });
    await expect(toggle).toBeVisible();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "一起想想看" })).toBeFocused();
  });
});

/** 孩子想再挑一個好習慣故事：聽完一段、關掉播放器、按「回故事屋」，要回到剛剛那一排。 */
test.describe("從故事回到剛剛那一排", () => {
  for (const { name, height, theme } of [
    { name: "日間 390×664", height: 664, theme: "light" },
    { name: "夜間 390×844", height: 844, theme: "night" },
  ]) {
    test.describe(name, () => {
      test.use({ viewport: { width: 390, height }, isMobile: true, hasTouch: true, serviceWorkers: "block" });

      test("首頁好習慣故事 → 單集 → 播放 → 關閉 → 回故事屋", async ({ page }) => {
        await page.addInitScript((value) => {
          if (localStorage.getItem("cheche:progress")) return;
          localStorage.setItem("cheche:progress", JSON.stringify({ preferences: { theme: value } }));
        }, theme);
        await page.goto("/");
        await page.getByRole("link", { name: "好習慣故事" }).first().click();
        const topic = page.getByRole("button", { name: "選擇主題" });
        await expect(topic).toContainText("生活好習慣");
        const cards = page.locator('main [data-story-list="catalog"] > li');
        const count = await cards.count();

        await bringCardIntoView(page, "ep-15");
        await storyLink(page, "ep-15").tap();
        await expect(page).toHaveURL(/\/story\/ep-15$/);
        await page.locator('main a[href="/story/ep-15/play"]').first().click();
        // 「開始看故事」那一按就開始播，不用再按一次。
        await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeVisible({ timeout: 15_000 });
        await expect
          .poll(async () => Number(await page.getByRole("slider").inputValue()), { timeout: 15_000 })
          .toBeGreaterThan(0);
        await page.getByRole("link", { name: "關閉" }).click();
        await expect(page).toHaveURL(/\/story\/ep-15$/);
        await page.getByRole("link", { name: "回故事屋" }).click();

        await expect(page).toHaveURL(/\/stories\?tag=/);
        await expect(topic).toContainText("生活好習慣");
        await expect(cards).toHaveCount(count);
        await expectBackAtCard(page, "ep-15");
        await expect(page.locator("audio")).toHaveCount(0);
      });
    });
  }
});

/** 收藏與角色圖鑑這兩條路，從頭按到尾，不預先寫好瀏覽器資料。 */
test.describe("孩子主路徑", () => {
  test.use({ viewport: PHONE, isMobile: true, hasTouch: true, serviceWorkers: "block" });

  test("按愛心收藏 → 故事屋看得到 → 重新打開還在 → 取消後不見", async ({ page }) => {
    const favorite = storyLink(page, "ep-15", "favorites");
    const heading = page.getByRole("heading", { name: "常聽的故事" });

    await page.goto("/stories");
    await expect(storyLink(page, "ep-15")).toBeAttached();
    await expect(heading).toHaveCount(0);

    await page.goto("/story/ep-15");
    await page.getByRole("button", { name: "加入最愛" }).tap();
    await expect(page.getByRole("button", { name: "取消收藏" })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/stories");
    await expect(heading).toBeVisible();
    await expect(favorite).toBeVisible();
    await page.reload();
    await expect(favorite).toBeVisible();

    await favorite.tap();
    await expect(page).toHaveURL(/\/story\/ep-15$/);
    await page.getByRole("button", { name: "取消收藏" }).tap();
    await expect(page.getByRole("button", { name: "加入最愛" })).toHaveAttribute("aria-pressed", "false");

    await page.goto("/stories");
    await expect(storyLink(page, "ep-15")).toBeAttached();
    await expect(heading).toHaveCount(0);
  });

  test("角色圖鑑 → 聽那一集 → 返回，還看得到剛剛那位角色", async ({ page }) => {
    await page.goto("/characters");
    // 挑最後一位只出場一集的角色：在頁面下方，回來時位置跑掉才看得出來。
    const link = page.getByRole("link", { name: /^聽 .*的出場故事/ }).last();
    const name = (await link.getAttribute("aria-label"))!;
    const href = (await link.getAttribute("href"))!;
    await link.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => document.fonts.ready);
    const topOf = () => link.evaluate((el) => el.getBoundingClientRect().top);
    await expect
      .poll(async () => {
        const first = await topOf();
        await page.waitForTimeout(100);
        return (await topOf()) - first;
      })
      .toBe(0);
    const before = await topOf();
    await link.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator(`main a[href="${href}/play"]`).first()).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/characters$/);
    const card = page.getByRole("link", { name, exact: true });
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => Math.abs((await card.evaluate((el) => el.getBoundingClientRect().top)) - before), { message: "回到剛剛的位置" })
      .toBeLessThanOrEqual(8);
  });
});
