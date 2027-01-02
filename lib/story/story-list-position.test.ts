// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { clickedStoryPlace, restoreStoryPlace } from "./story-list-position";

const box = (top: number, height = 100) => ({ top, height, bottom: top + height }) as DOMRect;

/** 依 `data-top` 給每個 li 一個文件座標，量到的位置會隨 scrollY 變。 */
function layout(html: string): HTMLElement {
  document.body.innerHTML = `<main>${html}</main>`;
  document.querySelectorAll("li").forEach((li) => {
    li.getBoundingClientRect = () => box(Number(li.dataset.top) - window.scrollY);
  });
  return document.querySelector("main")!;
}

let resized: () => void;

beforeEach(() => {
  Object.assign(window, { scrollY: 0, innerHeight: 700 });
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 9000 });
  const moveTo = (top: number) => Object.assign(window, { scrollY: top });
  vi.stubGlobal("scrollBy", vi.fn(({ top }: ScrollToOptions) => moveTo(window.scrollY + top!)));
  vi.stubGlobal("scrollTo", vi.fn(({ top }: ScrollToOptions) => moveTo(top!)));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {
        resized = () => {};
      }
    },
  );
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const LISTS = `
  <ul data-story-list="favorites"><li data-top="1000"><a id="favorite" href="/story/ep-9">9</a></li></ul>
  <ul data-story-list="catalog">
    <li data-top="5000"><a id="catalog" href="/story/ep-9"><b>9</b></a></li>
    <li data-top="5200"><a id="other" href="/story/ep-90">90</a></li>
  </ul>
  <a id="latest" href="/story/ep-45">最新</a><a id="topic" href="/topic">主題</a>`;

describe("clickedStoryPlace", () => {
  const click = (selector: string, init: MouseEventInit = {}) => {
    let place: ReturnType<typeof clickedStoryPlace> = null;
    const root = document.querySelector("main")!;
    const listen = (event: MouseEvent) => {
      place = clickedStoryPlace(event);
      event.preventDefault();
    };
    root.addEventListener("click", listen, { once: true });
    document.querySelector(selector)!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, ...init }),
    );
    return place;
  };

  test("記下是哪一區的哪張卡；最新一集不在任何一區", () => {
    layout(LISTS);
    expect(click("#catalog b")).toEqual({ href: "/story/ep-9", list: "catalog", top: 5000 });
    expect(click("#favorite")).toMatchObject({ list: "favorites", top: 1000 });
    expect(click("#latest")).toMatchObject({ href: "/story/ep-45", list: null });
  });

  test("另開分頁和不是故事的連結不記", () => {
    layout(LISTS);
    expect(click("#catalog", { metaKey: true })).toBeNull();
    expect(click("#catalog", { ctrlKey: true })).toBeNull();
    expect(click("#topic")).toBeNull();
  });
});

describe("restoreStoryPlace", () => {
  const place = { href: "/story/ep-9", list: "catalog", top: 300 };
  const focusedId = () => document.activeElement?.id;

  test("目錄的卡放回原位並拿到焦點，不會跑到收藏裡的同一集", () => {
    restoreStoryPlace(layout(LISTS), place);
    expect(window.scrollY).toBe(4700);
    expect(focusedId()).toBe("catalog");
  });

  test("收藏已取消：退回目錄裡的同一集", () => {
    const root = layout(LISTS);
    root.querySelector('[data-story-list="favorites"]')!.remove();
    restoreStoryPlace(root, { ...place, list: "favorites" });
    expect(focusedId()).toBe("catalog");
  });

  test("點的時候只露出一部分：挪到整張看得見", () => {
    restoreStoryPlace(layout(LISTS), { ...place, top: -40 });
    expect(window.scrollY).toBe(4992);
    restoreStoryPlace(layout(LISTS), { ...place, top: 690 });
    expect(5000 - window.scrollY).toBe(592);
  });

  test("卡片比畫面高：看到哪一段照原本的，只補到填滿畫面", () => {
    Object.assign(window, { innerHeight: 90 });
    const topAfter = (top: number) => {
      restoreStoryPlace(layout(LISTS), { ...place, top });
      return 5000 - window.scrollY;
    };
    expect(topAfter(-10)).toBe(-10);
    expect(topAfter(60)).toBe(8);
    expect(topAfter(-80)).toBe(-18);
  });

  test("整集都不在了：從最上面開始，不搶焦點", () => {
    Object.assign(window, { scrollY: 800 });
    restoreStoryPlace(layout(LISTS), { ...place, href: "/story/ep-999" });
    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  test("別的元素已經有焦點時不搶", () => {
    const root = layout(LISTS);
    document.querySelector<HTMLElement>("#topic")!.focus();
    restoreStoryPlace(root, place);
    expect(focusedId()).toBe("topic");
  });

  test("版面之後變動會再對齊；使用者一操作就放手", () => {
    const root = layout(LISTS);
    const card = document.querySelector<HTMLElement>("#catalog")!.closest("li")!;
    restoreStoryPlace(root, place);
    card.dataset.top = "5050";
    resized();
    expect(window.scrollY).toBe(4750);

    window.dispatchEvent(new Event("pointerdown"));
    card.dataset.top = "5100";
    resized();
    expect(window.scrollY).toBe(4750);
  });

  test("頁面自己捲到別處也放手", () => {
    restoreStoryPlace(layout(LISTS), place);
    Object.assign(window, { scrollY: 100 });
    window.dispatchEvent(new Event("scroll"));
    resized();
    expect(window.scrollY).toBe(100);
  });

  test("頁面變短被夾到底不算使用者捲動：之後長回來仍會對齊", () => {
    restoreStoryPlace(layout(LISTS), place);
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 4000 });
    Object.assign(window, { scrollY: 3300 });
    window.dispatchEvent(new Event("scroll"));
    resized();
    expect(window.scrollY).toBe(4700);
  });

  test("路由器重試把頁面拉回頂端：放回原位一次，第二次就放手", () => {
    restoreStoryPlace(layout(LISTS), place);
    const jumpToTop = () => {
      Object.assign(window, { scrollY: 0 });
      window.dispatchEvent(new Event("scroll"));
    };
    jumpToTop();
    expect(window.scrollY).toBe(4700);
    jumpToTop();
    resized();
    expect(window.scrollY).toBe(0);
  });

  test("對齊期間暫停瀏覽器的捲動錨定，停止後還原", () => {
    const stop = restoreStoryPlace(layout(LISTS), place);
    const anchor = () => document.documentElement.style.getPropertyValue("overflow-anchor");
    expect(anchor()).toBe("none");
    stop();
    expect(anchor()).toBe("");
  });
});
