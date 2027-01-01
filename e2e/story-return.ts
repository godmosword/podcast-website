import { expect, type Page } from "@playwright/test";

/** 列表裡的哪一區：同一集可能同時出現在「常聽的故事」與目錄。 */
export type StoryListArea = "favorites" | "catalog";

const areaSelector = (area: StoryListArea) => `main [data-story-list="${area}"]`;

export const storyLink = (page: Page, slug: string, area: StoryListArea = "catalog", prefix = "") =>
  page.locator(`${areaSelector(area)} a[href="${prefix}/story/${slug}"]`);

/** 那張卡在視窗裡的位置，以及卡片中心點實際點得到誰。不會捲動頁面。 */
export const cardState = (page: Page, slug: string, area: StoryListArea = "catalog", prefix = "") =>
  page.evaluate(
    ({ selector }) => {
      const link = document.querySelector<HTMLAnchorElement>(selector);
      const card = link?.closest("li");
      if (!link || !card) return null;
      const box = card.getBoundingClientRect();
      const nav = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return {
        top: Math.round(box.top),
        fullyVisible: box.top >= Math.max(0, nav) - 1 && box.bottom <= window.innerHeight + 1,
        hittable: Boolean(hit && link.contains(hit)),
        focused: document.activeElement === link,
      };
    },
    { selector: `${areaSelector(area)} a[href="${prefix}/story/${slug}"]` },
  );

/** 頁面自己記下點卡片那一刻的位置：換字型會移動版面，點之前量的不準。站內換頁不會清掉。 */
const watchClicks = (page: Page) =>
  page.evaluate(() => {
    const store = window as unknown as { clickedCardTop?: number; watchingCards?: boolean };
    if (store.watchingCards) return;
    store.watchingCards = true;
    window.addEventListener(
      "click",
      (event) => {
        const card = (event.target as Element).closest("main [data-story-list] li");
        if (card) store.clickedCardTop = card.getBoundingClientRect().top;
      },
      true,
    );
  });

/** 把卡片捲到畫面中間（一般人點卡片時的位置），等位置停住。 */
export async function bringCardIntoView(page: Page, slug: string, area: StoryListArea = "catalog", prefix = "") {
  await watchClicks(page);
  const link = storyLink(page, slug, area, prefix);
  let last = Number.NaN;
  await expect
    .poll(async () => {
      await link.evaluate((el) => el.closest("li")?.scrollIntoView({ block: "center", behavior: "instant" }));
      const top = (await cardState(page, slug, area, prefix))?.top ?? Number.NaN;
      const settled = top === last;
      last = top;
      return settled;
    })
    .toBe(true);
}

/**
 * 畫面上實際看到的偏移：等這一影格畫完才量。換字型時版面先動、同一影格內才對齊，
 * 在中途量會量到從來沒畫出來的位置。
 */
const paintedOffset = (page: Page, selector: string) =>
  page.evaluate(
    (target) =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = () => {
            const clicked = (window as unknown as { clickedCardTop?: number }).clickedCardTop ?? Number.NaN;
            const now = document.querySelector(target)?.closest("li")?.getBoundingClientRect().top ?? Number.NaN;
            resolve(Math.round(Math.abs(now - clicked)));
          };
          port2.postMessage(null);
        });
      }),
    selector,
  );

/** 回到列表後：不補捲動，原卡就在原位、點得到、拿著焦點，而且之後也不再跑掉。 */
export async function expectBackAtCard(page: Page, slug: string, area: StoryListArea = "catalog", prefix = "") {
  await expect
    .poll(() => cardState(page, slug, area, prefix), { message: `${slug} 應該回到原本的位置` })
    .toMatchObject({ fullyVisible: true, hittable: true, focused: true });
  const selector = `${areaSelector(area)} a[href="${prefix}/story/${slug}"]`;
  const offsets: number[] = [];
  for (let frame = 0; frame < 20; frame += 1) offsets.push(await paintedOffset(page, selector));
  expect(Math.max(...offsets), `返回後每一影格離點下去的位置幾 px：${offsets.join(",")}`).toBeLessThanOrEqual(2);
}
