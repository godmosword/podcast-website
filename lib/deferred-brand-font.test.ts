// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMMON_CHARS } from "@/app/fonts/brand/common-chars";
import {
  BRAND_FONTS_COLD_ATTRIBUTE,
  BRAND_FONTS_INIT_SCRIPT,
  BRAND_FONTS_STORAGE_KEY,
  FIRST_IMAGE_WAIT_MS,
  startDeferredBrandFonts,
} from "./deferred-brand-font";

const load = vi.fn<(font: string, text?: string) => Promise<FontFace[]>>(async () => []);
const check = vi.fn<(font: string, text?: string) => boolean>(() => false);

function mountMain(kind: string, html = "") {
  const main = document.createElement("main");
  main.dataset.deferredBrandFont = kind;
  main.innerHTML = html;
  document.body.append(main);
  return main;
}

/** 背景抓全站常用段的那兩次不算，只看這一頁自己抓的。 */
const pageLoads = () =>
  load.mock.calls.filter(([, text]) => text !== COMMON_CHARS.huninn && text !== COMMON_CHARS.gensen);

/** `naturalWidth` 是 0 代表載入失敗：瀏覽器這時 `complete` 一樣是 true。 */
function setComplete(img: Element, complete: boolean, naturalWidth = complete ? 960 : 0) {
  Object.defineProperty(img, "complete", { configurable: true, value: complete });
  Object.defineProperty(img, "naturalWidth", { configurable: true, value: naturalWidth });
}

/** 1ms：在計時器回呼裡再排的 0ms 計時器，假時鐘會排到下一毫秒。 */
const flush = () => vi.advanceTimersByTimeAsync(1);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("requestIdleCallback", undefined);
  Object.defineProperty(document, "fonts", { configurable: true, value: { load, check } });
  load.mockClear();
  check.mockReset().mockReturnValue(false);
});

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.removeAttribute(BRAND_FONTS_COLD_ATTRIBUTE);
  localStorage.clear();
  Reflect.deleteProperty(document, "fonts");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("startDeferredBrandFonts", () => {
  it("只問頁面用到的字：標題問源泉圓體、內文問粉圓，<script> 裡的字不算", async () => {
    const main = mountMain(
      "stories",
      `<h1 style="font-family: Fredoka, gensenRounded, huninn">車車故事</h1><p>故事好聽</p><script type="application/ld+json">{"a":"密"}</script>`,
    );
    startDeferredBrandFonts(main);
    await flush();
    expect(pageLoads()).toEqual([
      ["400 1rem huninn", "故事好聽"],
      ["700 1rem gensenRounded", "車故事"],
    ]);
  });

  it("播放頁：換字前靠 brand-display 記號認出標題", async () => {
    const main = mountMain("story-play", `<h1 style="font-family: Fredoka, sans-serif, brand-display">大黃</h1><p>第一句</p>`);
    startDeferredBrandFonts(main);
    await flush();
    expect(pageLoads()).toEqual([
      ["400 1rem huninn", "第一句"],
      ["700 1rem gensenRounded", "大黃"],
    ]);
  });

  it("一般頁面：閒下來就載字型，載好才標記 ready", async () => {
    const main = mountMain("stories", "<img>");
    setComplete(main.querySelector("img")!, false);
    startDeferredBrandFonts(main);
    expect(load).not.toHaveBeenCalled();
    await flush();
    expect(pageLoads()).toHaveLength(2);
    expect(main.dataset.brandFonts).toBe("ready");
  });

  it("播放頁：首圖還沒到就不抓字型；播放器換掉骨架的 img 後，新的那張載完也算", async () => {
    const main = mountMain("story-play", "<div><img></div>");
    setComplete(main.querySelector("img")!, false);
    startDeferredBrandFonts(main);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(load).not.toHaveBeenCalled();

    main.innerHTML = "<section><img></section>";
    main.querySelector("img")!.dispatchEvent(new Event("load"));
    await flush();
    expect(pageLoads()).toHaveLength(2);
    expect(main.dataset.brandFonts).toBe("ready");
  });

  it("播放頁：首圖載入失敗不算載完，等退回的 JPG 載好才抓字型", async () => {
    const main = mountMain("story-play", "<img>");
    const img = main.querySelector("img")!;
    setComplete(img, true, 0);
    startDeferredBrandFonts(main);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(load).not.toHaveBeenCalled();

    img.dispatchEvent(new Event("load"));
    await flush();
    expect(pageLoads()).toHaveLength(2);
  });

  it("播放頁：首圖已經在畫面上，或根本沒有圖，就不等", async () => {
    const cached = mountMain("story-play", "<img>");
    setComplete(cached.querySelector("img")!, true);
    startDeferredBrandFonts(cached);
    await flush();
    expect(cached.dataset.brandFonts).toBe("ready");

    const empty = mountMain("story-play");
    startDeferredBrandFonts(empty);
    await flush();
    expect(empty.dataset.brandFonts).toBe("ready");
  });

  it("播放頁：圖一直載不到，等到上限仍會換回品牌字，而且只載一次", async () => {
    const main = mountMain("story-play", "<img>");
    const img = main.querySelector("img")!;
    setComplete(img, false);
    startDeferredBrandFonts(main);
    img.dispatchEvent(new Event("error"));
    await vi.advanceTimersByTimeAsync(FIRST_IMAGE_WAIT_MS - 1);
    expect(load).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(main.dataset.brandFonts).toBe("ready");
    img.dispatchEvent(new Event("load"));
    await flush();
    expect(pageLoads()).toHaveLength(2);
  });

  it("播放頁：站內換頁時字型早就在了，直接用品牌字，不閃一下系統字", () => {
    check.mockReturnValue(true);
    const main = mountMain("story-play", "<img>");
    setComplete(main.querySelector("img")!, false);
    startDeferredBrandFonts(main);
    expect(main.dataset.brandFonts).toBe("ready");
    expect(pageLoads()).toEqual([]);
  });

  it("離開頁面後不再載字型、不改舊的 main", async () => {
    const main = mountMain("story-play", "<img>");
    const img = main.querySelector("img")!;
    setComplete(img, false);
    startDeferredBrandFonts(main)();
    img.dispatchEvent(new Event("load"));
    await vi.advanceTimersByTimeAsync(FIRST_IMAGE_WAIT_MS);
    expect(load).not.toHaveBeenCalled();
    expect(main.dataset.brandFonts).toBeUndefined();
  });

  it("字型載不到（離線）：留在系統字，不丟出未處理的錯誤", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    load.mockRejectedValueOnce(new Error("NetworkError"));
    const main = mountMain("story-play");
    startDeferredBrandFonts(main);
    await flush();
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", unhandled);
    expect(main.dataset.brandFonts).toBeUndefined();
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("沒有 document.fonts 的瀏覽器直接用品牌字", async () => {
    Reflect.deleteProperty(document, "fonts");
    const main = mountMain("stories");
    startDeferredBrandFonts(main);
    await flush();
    expect(main.dataset.brandFonts).toBe("ready");
  });
});

describe("第一次來（字型還沒下載過）", () => {
  const isCold = () => document.documentElement.hasAttribute(BRAND_FONTS_COLD_ATTRIBUTE);
  const runInitScript = () => new Function(BRAND_FONTS_INIT_SCRIPT)();

  it("沒有 data-deferred-brand-font 的頁面：第一屏的圖都到了才抓字型，抓好就換字並記住", async () => {
    runInitScript();
    expect(isCold()).toBe(true);
    document.body.innerHTML = `<main><p>關於</p><img id="top"><img id="below"></main>`;
    const top = document.querySelector("#top")!;
    const below = document.querySelector("#below")!;
    for (const [image, y] of [[top, 100], [below, 5_000]] as const) {
      setComplete(image, false);
      image.getBoundingClientRect = () => new DOMRect(0, y, 200, 200);
    }
    startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(load).not.toHaveBeenCalled();

    setComplete(top, true);
    top.dispatchEvent(new Event("load"));
    await flush();
    expect(load).toHaveBeenCalledWith("400 1rem huninn", "關於");
    expect(isCold()).toBe(false);

    // 換好字之後，背景抓齊全站常用的段，才記成來過。
    await flush();
    expect(load).toHaveBeenCalledWith("400 1rem huninn", COMMON_CHARS.huninn);
    expect(load).toHaveBeenCalledWith("700 1rem gensenRounded", COMMON_CHARS.gensen);
    runInitScript();
    expect(isCold()).toBe(false);
  });

  it("背景還沒抓齊就斷線：下次照第一次來處理", async () => {
    runInitScript();
    document.body.innerHTML = "<main><p>關於</p></main>";
    load.mockImplementation(async (_, text) => {
      if (text === COMMON_CHARS.huninn) throw new Error("NetworkError");
      return [];
    });
    startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(10);
    load.mockImplementation(async () => []);
    expect(isCold()).toBe(false);
    runInitScript();
    expect(isCold()).toBe(true);
  });

  it("回訪：這一頁的字交給瀏覽器自己抓，只在背景補常用段", async () => {
    document.body.innerHTML = "<main><p>關於</p></main>";
    startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(pageLoads()).toEqual([]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("消消樂有專屬字型：什麼都不抓；玩超過 12 秒再去別頁，照樣圖片先到", async () => {
    runInitScript();
    document.body.innerHTML = `<main data-game-id="candy-match"><p>開始</p></main>`;
    startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(13_000);
    expect(load).not.toHaveBeenCalled();
    expect(isCold()).toBe(true);
  });

  it("其他遊戲頁：第一屏的圖到了，在背景抓齊常用段；之後去別頁直接用品牌字", async () => {
    runInitScript();
    document.body.innerHTML = `<main data-game-id="dino-sushi"><p>開始</p><img></main>`;
    const image = document.querySelector("img")!;
    setComplete(image, false);
    image.getBoundingClientRect = () => new DOMRect(0, 100, 200, 200);
    startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(load).not.toHaveBeenCalled();

    setComplete(image, true);
    image.dispatchEvent(new Event("load"));
    await flush();
    expect(pageLoads()).toEqual([]);
    expect(load).toHaveBeenCalledTimes(2);
    expect(isCold()).toBe(false);
    expect(localStorage.getItem(BRAND_FONTS_STORAGE_KEY)).toBe("1");
  });

  it("遊戲頁還沒等到圖就離開：不抓", async () => {
    runInitScript();
    document.body.innerHTML = `<main data-game-id="dino-sushi"><p>開始</p><img></main>`;
    const image = document.querySelector("img")!;
    setComplete(image, false);
    image.getBoundingClientRect = () => new DOMRect(0, 100, 200, 200);
    const stop = startDeferredBrandFonts(null);
    await vi.advanceTimersByTimeAsync(2_000);
    stop();
    await vi.advanceTimersByTimeAsync(FIRST_IMAGE_WAIT_MS);
    expect(load).not.toHaveBeenCalled();
  });

  it("JS 沒接手時，12 秒後自己換回品牌字", async () => {
    runInitScript();
    await vi.advanceTimersByTimeAsync(12_000);
    expect(isCold()).toBe(false);
    expect(localStorage.getItem(BRAND_FONTS_STORAGE_KEY)).toBeNull();
  });
});
