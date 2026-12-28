import { expect, test } from "@playwright/test";

test.describe("/stories 可分享篩選", () => {
  test("無 query 時 canonical 指向 /stories", async ({ page }) => {
    await page.goto("/stories");
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /\/stories$/);
    await expect(page.getByRole("heading", { name: "全部故事" })).toBeVisible();
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).not.toHaveCount(0);
  });

  test("vehicle deep link 篩選結果與 URL 一致，reload 後仍在", async ({
    page,
  }) => {
    await page.goto("/stories?vehicle=%E6%95%91%E8%AD%B7%E8%BB%8A");
    await expect(page).toHaveURL(/vehicle=/);
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "救護車",
    );
    const cards = page.locator('main a[href^="/story/"]');
    await expect(cards.first()).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/vehicle=/);
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "救護車",
    );
  });

  test("tag deep link 與 q 搜尋可分享", async ({ page }) => {
    await page.goto("/stories?tag=%E6%88%90%E9%95%B7%E5%8B%87%E6%B0%A3");
    await expect(page.getByRole("button", { name: "選擇主題" })).toContainText(
      "成長勇氣",
    );
    await page.getByRole("button", { name: "選擇主題" }).click();
    const options = page.getByRole("option");
    await expect(options).toHaveText([
      "全部主題",
      "成長勇氣",
      "責任品格",
      "生活好習慣",
      "情緒管理",
      "交友與合作助人",
      "安全與自我保護",
      "思考與創造",
    ]);
    await page.keyboard.press("Escape");

    await page.goto("/stories?q=%E8%B3%BD%E8%BB%8A");
    await expect(page.getByText(/搜尋「賽車」/)).toBeVisible();
  });

  test("history back／forward 還原 deep link 篩選", async ({ page }) => {
    await page.goto("/stories");
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "車車角色",
    );
    await page.goto("/stories?vehicle=%E6%95%91%E8%AD%B7%E8%BB%8A");
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "救護車",
    );
    await page.goBack();
    await expect(page).toHaveURL(/\/stories$/);
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "車車角色",
    );
    await page.goForward();
    await expect(page).toHaveURL(/vehicle=/);
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "救護車",
    );
  });

  test("選車後寫入 URL，清除後回到無 query", async ({ page }) => {
    await page.goto("/stories");
    await page.getByRole("button", { name: "選擇車車" }).click();
    await page.getByRole("option", { name: "救護車" }).click();
    await expect(page).toHaveURL(/vehicle=/);
    await page.getByRole("button", { name: "清除篩選" }).click();
    await expect(page).toHaveURL(/\/stories$/);
    await expect(page.getByRole("button", { name: "選擇車車" })).toContainText(
      "車車角色",
    );
  });

  test("下拉選單關閉後把焦點還給觸發器並關聯 listbox", async ({ page }) => {
    await page.goto("/stories");
    const trigger = page.getByRole("button", { name: "選擇車車" });
    await trigger.click();
    const listId = await trigger.getAttribute("aria-controls");
    expect(listId).toBeTruthy();
    await expect(page.locator(`#${listId}`)).toHaveRole("listbox");

    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();

    await trigger.click();
    await page.getByRole("option", { name: "救護車" }).click();
    await expect(trigger).toBeFocused();
  });

  test("篩選 URL 的 canonical 仍是 /stories（不複製內容）", async ({
    page,
  }) => {
    await page.goto("/stories?vehicle=%E6%95%91%E8%AD%B7%E8%BB%8A");
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /\/stories$/);
    const href = await canonical.getAttribute("href");
    expect(href).not.toContain("vehicle=");
  });

  test("桌機可切換大圖／列表，重整維持列表且不先閃大圖", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/stories");
    const group = page.getByRole("group", { name: "故事列表顯示方式" });
    await expect(group).toBeVisible();
    const gridBtn = page.getByRole("button", { name: "大圖", exact: true });
    const listBtn = page.getByRole("button", { name: "列表", exact: true });
    await expect(gridBtn).toHaveAttribute("aria-pressed", "true");

    const firstCatalog = page
      .locator('section[aria-label="找故事"] a[href^="/story/"]')
      .first();
    await expect(firstCatalog).toBeVisible();
    await expect(firstCatalog).toHaveCSS("flex-direction", "column");

    const items = page.locator('section[aria-label="找故事"] li');
    const first = await items.nth(0).boundingBox();
    const third = await items.nth(2).boundingBox();
    expect(first && third).toBeTruthy();
    expect(Math.abs((first?.y ?? 0) - (third?.y ?? 0))).toBeLessThan(8);

    await listBtn.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-stories-view",
      "list",
    );
    await expect(firstCatalog).toHaveCSS("flex-direction", "row");
    await expect(listBtn).toHaveAttribute("aria-pressed", "true");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute(
      "data-stories-view",
      "list",
    );
    await expect(
      page.locator('section[aria-label="找故事"] a[href^="/story/"]').first(),
    ).toHaveCSS("flex-direction", "row");
  });

  test("390 與 767 不顯示切換鈕，列表維持橫式", async ({ page }) => {
    for (const width of [390, 767] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/stories");
      await expect(
        page.getByRole("group", { name: "故事列表顯示方式" }),
      ).toBeHidden();
      await expect(page.locator("html")).not.toHaveAttribute(
        "data-stories-view",
      );
      await expect(
        page.locator('section[aria-label="找故事"] a[href^="/story/"]').first(),
      ).toHaveCSS("flex-direction", "row");
    }
  });

  test("768 起兩欄大圖，切換鈕可見", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 800 });
    await page.goto("/stories");
    await expect(
      page.getByRole("group", { name: "故事列表顯示方式" }),
    ).toBeVisible();
    const items = page.locator('section[aria-label="找故事"] li');
    const first = await items.nth(0).boundingBox();
    const second = await items.nth(1).boundingBox();
    const third = await items.nth(2).boundingBox();
    expect(first && second && third).toBeTruthy();
    expect(Math.abs((first?.y ?? 0) - (second?.y ?? 0))).toBeLessThan(8);
    expect((third?.y ?? 0) - (first?.y ?? 0)).toBeGreaterThan(40);
  });

  test("找故事不顯示車車／主題欄位副標", async ({ page }) => {
    await page.goto("/stories");
    const bar = page.getByRole("region", { name: "找故事" });
    await expect(bar.getByRole("heading", { name: "找故事" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "選擇車車" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "選擇主題" })).toBeVisible();
    await expect(bar.getByText("車車", { exact: true })).toHaveCount(0);
    await expect(bar.getByText("主題", { exact: true })).toHaveCount(0);
  });
});

// iPhone Safari 扣掉網址列與工具列後約 390×664。這裡跑的是 Chromium，Safari 以真機驗收為準。
test.describe("/stories 手機版面", () => {
  test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

  // /stories 先用系統字、品牌字型載完才換（main[data-brand-fonts="ready"]）；換完再量，版面才是最終的。
  async function gotoStoriesSettled(page: import("@playwright/test").Page) {
    await page.goto("/stories");
    await expect(page.locator('main[data-brand-fonts="ready"]')).toHaveCount(1, { timeout: 15_000 });
    await page.evaluate(() => document.fonts.ready);
  }

  test("不捲動就看得到整張主圖；最新一集和兩個選單在同一個畫面放得下", async ({ page }) => {
    await gotoStoriesSettled(page);
    await expect(page.getByRole("img", { name: /日間遊樂園的黏土車車/ })).toBeInViewport({ ratio: 1 });
    const watch = page.getByText("立即看故事");
    await watch.evaluate((el) => el.closest("a")!.scrollIntoView({ block: "start" }));
    await expect(watch).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "選擇車車" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "選擇主題" })).toBeInViewport({ ratio: 1 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  // 收藏是 hydration 後才讀 localStorage 插進來的；排在選單下面，才不會把已經看到的選單推走。
  test("有收藏時，「常聽的故事」排在選單下面，目錄有自己的標題", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("chechecar-favorites", JSON.stringify(["ep-1", "ep-5"]));
    });
    await gotoStoriesSettled(page);
    const favorites = page.getByRole("heading", { name: "常聽的故事" });
    await expect(favorites).toBeVisible();
    const topic = await page.getByRole("button", { name: "選擇主題" }).boundingBox();
    const favoritesBox = await favorites.boundingBox();
    expect((favoritesBox?.y ?? 0) - (topic?.y ?? 0)).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { name: /^全部 \d+ 則故事$/ })).toHaveCount(1);

    // 一篩選就收起來，結果直接接在選單下。
    await page.getByRole("button", { name: "選擇主題" }).click();
    await page.getByRole("option").nth(1).click();
    await expect(page).toHaveURL(/tag=/);
    await expect(favorites).toHaveCount(0);
  });
});
