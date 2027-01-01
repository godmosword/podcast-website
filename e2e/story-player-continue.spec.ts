import { expect, type Page, test } from "@playwright/test";

/**
 * 接著聽與睡前定時（2026-12 全站審核 PLAY-01、PLAY-02）。
 * 單封面集不會換頁，以前播到 97 秒離開只記到 0 秒；定時到點以前被當成聽完。
 */
const SLUG = "ep-43";
const LEFT_AT = 97;

test.use({ serviceWorkers: "block" });

const playButton = (page: Page) => page.getByRole("button", { name: "播放", exact: true });
const currentTime = (page: Page) =>
  page.locator("audio").evaluate((el) => (el as HTMLAudioElement).currentTime);
const progress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("cheche:progress") ?? "{}"));

async function playFrom(page: Page, seconds: number) {
  await page.goto(`/story/${SLUG}/play`);
  await playButton(page).click();
  await expect.poll(() => currentTime(page), { timeout: 15_000 }).toBeGreaterThan(0);
  await page.locator("audio").evaluate((el, time) => {
    (el as HTMLAudioElement).currentTime = time;
  }, seconds);
  await expect.poll(() => currentTime(page), { timeout: 15_000 }).toBeGreaterThan(seconds + 0.3);
}

test.describe("單封面集離開再回來，從剛才的地方接著聽", () => {
  const LEAVE: Record<string, (page: Page) => Promise<unknown>> = {
    按暫停: (page) => page.getByRole("button", { name: "暫停", exact: true }).click(),
    直接換到別頁: (page) => page.goto("/stories"),
    站內按關閉: async (page) => {
      await page.getByRole("link", { name: "關閉" }).click();
      await expect(page).toHaveURL(new RegExp(`/story/${SLUG}$`));
    },
  };

  for (const [name, leave] of Object.entries(LEAVE)) {
    test(name, async ({ page }) => {
      await playFrom(page, LEFT_AT);
      await leave(page);
      await page.goto(`/story/${SLUG}/play`);
      await playButton(page).click();
      await expect
        .poll(() => page.locator("audio").evaluate((el) => (el as HTMLAudioElement).readyState), { timeout: 15_000 })
        .toBeGreaterThanOrEqual(3);
      const resumed = await currentTime(page);
      expect(resumed).toBeGreaterThan(LEFT_AT - 5);
      expect(resumed).toBeLessThan(LEFT_AT + 5);
    });
  }
});

test("睡前定時到點：道晚安、不算聽完，按「繼續聽」從停下的地方接著播", async ({ page }) => {
  await page.clock.install();
  await playFrom(page, LEFT_AT);
  await page.getByRole("button", { name: "睡前定時" }).click();
  await page.getByRole("menuitemradio", { name: "睡前 15 分" }).click();
  await page.clock.fastForward(15 * 60_000 + 1_000);

  const resume = page.getByRole("button", { name: "繼續聽" });
  await expect(resume).toBeVisible();
  await expect(page.getByText(/故事聽完/)).toHaveCount(0);
  const stoppedAt = await currentTime(page);
  const saved = await progress(page);
  expect(saved.engagement.storiesCompleted).toEqual([]);
  expect(saved.continue.slug).toBe(SLUG);
  expect(Math.abs(saved.continue.time - stoppedAt)).toBeLessThan(1);

  // 這顆回的是單集頁，不能跟單集頁上回列表的「回故事屋」同名。
  const backToEpisode = page.getByRole("link", { name: "回這一集" });
  await expect(backToEpisode).toHaveAttribute("href", `/story/${SLUG}`);
  for (const control of [resume, backToEpisode]) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }

  await resume.focus();
  // 按住不放：第二次 down 是連發，落在剛接手焦點的暫停鈕上，不能又停掉。
  await page.keyboard.down("Enter");
  await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(resume).toHaveCount(0);
  await expect(page.getByRole("button", { name: "暫停", exact: true })).toBeFocused();
  expect(await page.locator("audio").evaluate((el) => (el as HTMLAudioElement).paused)).toBe(false);
  // 定時用同樣長度重開。
  await expect(page.getByRole("button", { name: "睡前定時" })).toContainText(/1[45]:\d\d/);
  await expect.poll(() => currentTime(page), { timeout: 15_000 }).toBeGreaterThan(stoppedAt);
});
