import { expect, test } from "@playwright/test";
import {
  FEEDBACK_HERO_ALT,
  FEEDBACK_INVITE_CHILD,
  FEEDBACK_MAILTO_LINK,
  FEEDBACK_MESSAGE_LABEL,
  FEEDBACK_NICKNAME_LABEL,
  FEEDBACK_EMAIL_LABEL,
  FEEDBACK_PAGE_TITLE,
  FEEDBACK_PARENT_CONSENT_LABEL,
  FEEDBACK_PARENT_NOTE,
  FEEDBACK_PARENT_REQUIRED,
  FEEDBACK_SUBMIT_LABEL,
  FEEDBACK_UNAVAILABLE,
  FEEDBACK_WALL_HEADING,
} from "../lib/feedback-copy";

const FIXTURE_EMAIL = "secret-parent@example.com";

const REMOVED_COPY = [
  "這個當做蒐集資料，不會顯示在畫面上。",
  "你最想說的話",
  "先選一句試試看",
  "也歡迎寫下想聽的故事。",
  "給家長",
  "可以讓孩子說、爸媽幫忙打字。",
  "家長同意、馬米看過之後，才會貼上牆。",
  "請先勾選兩項同意，才能送出。",
  "馬米暫時用 email 收信。",
  "想聽挖土機",
  "最喜歡小紅賽車",
  "謝謝馬米說故事",
];

test.describe("站內留言牆 /feedback", () => {
  test("初始 HTML 就有表單，已刪文案不出現", async ({ page }) => {
    const response = await page.goto("/feedback");
    expect(response?.ok()).toBeTruthy();

    const html = await response!.text();
    expect(html).toContain('name="nickname"');
    expect(html).toContain('name="website"');
    expect(html).toContain('name="startedAt"');
    expect(html).toContain('name="parentGuardian"');
    expect(html).toContain(FEEDBACK_PARENT_CONSENT_LABEL);
    expect(html).toContain(FEEDBACK_PARENT_NOTE);

    await expect(page).toHaveURL(/\/feedback$/);
    expect(html).toContain("/feedback/hero.avif");
    await expect(
      page.getByRole("heading", { name: FEEDBACK_PAGE_TITLE, level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: FEEDBACK_HERO_ALT })).toBeVisible();
    await expect(page.getByRole("heading", { name: "寫給馬米", level: 2 })).toHaveCount(0);
    await expect(page.getByText("寫下想聽的故事再送出。")).toHaveCount(0);
    await expect(page.getByText(FEEDBACK_INVITE_CHILD)).toBeVisible();
    await expect(page.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toBeVisible();
    await expect(page.getByRole("textbox", { name: FEEDBACK_EMAIL_LABEL })).toBeVisible();
    await expect(page.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL })).toBeVisible();
    await expect(page.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL })).toBeVisible();
    await expect(page.getByText("還沒有公開留言")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(FIXTURE_EMAIL);
    const form = page.locator("form");
    for (const copy of REMOVED_COPY) {
      await expect(form).not.toContainText(copy);
    }
  });

  test("空牆沒有範例卡；有核准則列牆", async ({ page }) => {
    await page.goto("/feedback");

    const wall = page.getByLabel("公開留言牆");
    await expect(wall.getByLabel("示範留言")).toHaveCount(0);
    await expect(wall).not.toContainText("範例");

    const list = wall.getByRole("list");
    if (await list.count()) {
      await expect(list).toBeVisible();
    } else {
      await expect(
        wall.getByRole("heading", { name: FEEDBACK_WALL_HEADING, level: 2 }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "當第一個留言" })).toHaveCount(0);
    }
    await expect(page.getByText("還沒有公開留言")).toHaveCount(0);
  });

  test("沒勾家長確認不能送；勾了之後信箱仍可不填", async ({ page }) => {
    await page.goto("/feedback");

    const submit = page.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL });
    const parent = page.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL });
    const mailto = page.getByRole("link", { name: FEEDBACK_MAILTO_LINK });
    await expect(parent).toBeVisible();
    await expect(parent).not.toBeChecked();
    await expect(page.getByText(FEEDBACK_PARENT_NOTE)).toBeVisible();

    await page.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }).fill("小車");
    await page.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }).fill("謝謝馬米");

    if (await mailto.count()) {
      await expect(page.getByText(FEEDBACK_UNAVAILABLE)).toBeVisible();
      await expect(submit).toBeDisabled();
      await expect(mailto).toBeVisible();
      await expect(page.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toHaveValue(
        "小車",
      );
      return;
    }

    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      FEEDBACK_PARENT_REQUIRED,
    );
    await expect(page.getByRole("status")).toHaveCount(0);

    await parent.check();
    await expect(parent).toBeChecked();
    await expect(submit).toBeEnabled();

    // startedAt 在 hydration 寫入；最短填寫 3 秒，避免誤觸 FEEDBACK_TOO_FAST
    await page.waitForTimeout(3200);
    await submit.click();
    await expect(parent).toBeChecked();
    await expect(page.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toBeVisible();
  });

  test("無資料庫時停用站內送出，並引導改用 email", async ({ page }) => {
    await page.goto("/feedback");
    const mailto = page.getByRole("link", { name: FEEDBACK_MAILTO_LINK });
    test.skip((await mailto.count()) === 0, "這個環境已設定資料庫，改走站內送出");

    await expect(page.getByText(FEEDBACK_UNAVAILABLE)).toBeVisible();
    await expect(page.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL })).toBeDisabled();
    await expect(mailto).toBeVisible();
    await expect(mailto).toHaveAttribute("href", /^mailto:/);
  });

  test("無 JS 時表單仍在 HTML 裡可填", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const response = await page.goto("/feedback");
    expect(response?.ok()).toBeTruthy();

    const nickname = page.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL });
    await expect(nickname).toBeVisible();
    await nickname.fill("小車");
    await expect(nickname).toHaveValue("小車");
    const parent = page.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL });
    await expect(parent).toBeVisible();
    await expect(parent).toHaveAttribute("required", "");
    const submit = page.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL });
    const mailto = page.getByRole("link", { name: FEEDBACK_MAILTO_LINK });
    if (await mailto.count()) {
      await expect(submit).toBeDisabled();
      await expect(page.getByText(FEEDBACK_UNAVAILABLE)).toBeVisible();
    } else {
      await expect(submit).toBeEnabled();
    }
    await context.close();
  });

  test("頂欄留言連 /feedback 且目前頁；抽屜沒有留言列", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/feedback");

    const topFeedback = page.getByRole("link", { name: "留言", exact: true });
    await expect(topFeedback).toBeVisible();
    await expect(topFeedback).toHaveAttribute("href", "/feedback");
    await expect(topFeedback).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: "選單", exact: true }).click();
    const drawer = page.getByRole("navigation", { name: "網站選單" });
    await expect(drawer.getByRole("link", { name: "留言", exact: true })).toHaveCount(0);
  });

  test("審核確認頁：無效連結只顯示說明，不進索引、不快取、不送 Referer", async ({ page, request }) => {
    const response = await page.goto("/feedback/moderate?id=1&action=published&exp=1&sig=x");
    expect(response?.ok()).toBeTruthy();
    const headers = response!.headers();
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["referrer-policy"]).toBe("no-referrer");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("heading", { name: "留言審核確認", level: 1 })).toBeVisible();
    await expect(page.getByText("這個審核連結無效")).toBeVisible();
    await expect(page.getByRole("button", { name: /確認/ })).toHaveCount(0);

    // 信箱掃描會預先打開連結：GET 不能有任何審核入口
    expect((await request.get("/api/feedback/moderate")).status()).toBe(405);
  });

  test("/studio/feedback 不進索引", async ({ page }) => {
    const response = await page.goto("/studio/feedback");
    expect(response?.ok()).toBeTruthy();
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveAttribute("content", /noindex/);
  });
});
