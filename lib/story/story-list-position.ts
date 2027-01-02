import type { StoryListReturn } from "@/lib/story/story-list-return";

const LIST_ATTRIBUTE = "data-story-list";
const EDGE_GAP = 8;

type StoryLinkPlace = Pick<StoryListReturn, "href" | "list" | "top">;

/** 量外層的 `<li>`、扣掉它留給陰影的內距：卡片本身有捲動進場的位移，直接量會飄。 */
function cardBox(link: Element): { top: number; height: number } {
  const item = link.closest("li") ?? link;
  const { top, height } = item.getBoundingClientRect();
  if (item === link) return { top, height };
  const style = getComputedStyle(item);
  const before = Number.parseFloat(style.paddingTop) || 0;
  const after = Number.parseFloat(style.paddingBottom) || 0;
  return { top: top + before, height: height - before - after };
}

/** 這次點擊會在同一分頁打開哪張故事卡；另開分頁、右鍵、不是故事卡都回 null。 */
export function clickedStoryPlace(event: MouseEvent): StoryLinkPlace | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest('a[href*="/story/"]') : null;
  const href = link?.getAttribute("href");
  if (!link || !href) return null;
  return {
    href,
    list: link.closest(`[${LIST_ATTRIBUTE}]`)?.getAttribute(LIST_ATTRIBUTE) ?? null,
    top: cardBox(link).top,
  };
}

/** 原本那張卡。收藏被取消時退回目錄裡的同一集；整集都不在了回 null。 */
function findStoryLink(root: ParentNode, { href, list }: StoryLinkPlace): HTMLElement | null {
  const links = [...root.querySelectorAll<HTMLElement>("a[href]")].filter(
    (link) => link.getAttribute("href") === href,
  );
  const listOf = (link: Element) => link.closest(`[${LIST_ATTRIBUTE}]`)?.getAttribute(LIST_ATTRIBUTE) ?? null;
  return links.find((link) => listOf(link) === list) ?? links.at(-1) ?? null;
}

/**
 * 原本的位置；點的時候卡片只露出一部分的話，挪到整張看得見、不被頂欄蓋住。
 * 卡片比畫面高（手機橫放）就只保證它填滿畫面，看到哪一段照原本的。
 */
function targetTop(link: HTMLElement, savedTop: number): number {
  const underNav = underNavTop();
  const aboveFold = window.innerHeight - cardBox(link).height - EDGE_GAP;
  return Math.max(Math.min(underNav, aboveFold), Math.min(savedTop, Math.max(underNav, aboveFold)));
}

const USER_INPUTS = ["pointerdown", "touchstart", "wheel", "keydown", "click"] as const;

/** 頂欄佔掉的高度；內容要從這條線以下開始才看得到。 */
function underNavTop(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || EDGE_GAP;
}

/** 把原卡放回點下去時的位置，並把焦點還給它。回傳值是停止函式。 */
export function restoreStoryPlace(root: HTMLElement, place: StoryLinkPlace): () => void {
  const align = (): boolean => {
    const link = findStoryLink(root, place);
    if (!link) return false;
    const delta = cardBox(link).top - targetTop(link, place.top);
    if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: "instant" });
    return true;
  };

  if (!align()) {
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {};
  }
  if (!document.activeElement || document.activeElement === document.body) {
    findStoryLink(root, place)?.focus({ preventScroll: true });
  }

  return keepAligned(root, align);
}

/**
 * 剛選好主題／車車：停在「找故事」，選了什麼和第一個符合的故事都在畫面上。
 * 矮螢幕兩個放不下時再往下一點，最多讓出「找故事」標題，選單一定看得到。
 * 第一張卡本來就整張看得到時不動。回傳值是停止函式。
 */
export function showFilterResults(root: HTMLElement): () => void {
  const finder = root.querySelector<HTMLElement>("[data-story-finder]");
  const pickers = finder?.querySelector<HTMLElement>("[data-story-pickers]");
  if (!finder || !pickers) return () => {};
  const firstCard = () => {
    const link = root.querySelector(`[${LIST_ATTRIBUTE}="catalog"] a[href]`);
    return link ? cardBox(link) : null;
  };
  const card = firstCard();
  if (card && card.top >= underNavTop() && card.top + card.height <= window.innerHeight) return () => {};

  const align = () => {
    const underNav = underNavTop();
    const first = firstCard();
    const toFinder = finder.getBoundingClientRect().top - underNav;
    const toPickers = pickers.getBoundingClientRect().top - underNav;
    const toWholeCard = first ? first.top + first.height + EDGE_GAP - window.innerHeight : toFinder;
    const delta = Math.min(Math.max(toFinder, toWholeCard), toPickers);
    if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: "instant" });
  };
  align();
  return keepAligned(root, align);
}

/**
 * 換字型、`content-visibility` 換成實際高度都會在之後改變版面，所以版面一變就再對齊一次；
 * 使用者一操作、或（例如螢幕閱讀器）捲到別處，就完全放手。回傳值是停止函式。
 */
function keepAligned(root: HTMLElement, align: () => void): () => void {
  // Chrome 的捲動錨定也會在版面變動時改 scrollY，會被誤認成使用者在捲；對齊期間只留一個人負責。
  const pageStyle = document.documentElement.style;
  pageStyle.setProperty("overflow-anchor", "none");
  let alignedAt = window.scrollY;
  let routerMayScroll = true;
  const realign = () => {
    align();
    alignedAt = window.scrollY;
  };
  const observer = new ResizeObserver(realign);
  const stop = () => {
    observer.disconnect();
    pageStyle.removeProperty("overflow-anchor");
    window.removeEventListener("scroll", onScroll);
    USER_INPUTS.forEach((type) => window.removeEventListener(type, stop, true));
  };
  function onScroll() {
    // 列表還沒預先載好就按返回時，Next 會重試一次導覽，而重試固定捲回頂端、不理會 scroll={false}
    // （next 16.4 server-patch-reducer）。沒有人操作卻直接跳到 0，就是它；只讓一次。
    if (routerMayScroll && window.scrollY === 0 && alignedAt > 1) {
      routerMayScroll = false;
      realign();
      return;
    }
    // 頁面變短時瀏覽器會把捲動位置夾到底，不是有人在捲。
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    if (!atBottom && Math.abs(window.scrollY - alignedAt) > 1) stop();
  }
  observer.observe(root);
  window.addEventListener("scroll", onScroll, { passive: true });
  USER_INPUTS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
  return stop;
}
