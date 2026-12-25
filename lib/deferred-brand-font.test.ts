// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIRST_IMAGE_WAIT_MS, startDeferredBrandFonts } from "./deferred-brand-font";

const load = vi.fn(async () => []);
const check = vi.fn(() => false);

function mountMain(kind: string, html = "") {
  const main = document.createElement("main");
  main.dataset.deferredBrandFont = kind;
  main.innerHTML = html;
  document.body.append(main);
  return main;
}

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
  Reflect.deleteProperty(document, "fonts");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("startDeferredBrandFonts", () => {
  it("一般頁面：閒下來就載字型，載好才標記 ready", async () => {
    const main = mountMain("stories", "<img>");
    setComplete(main.querySelector("img")!, false);
    startDeferredBrandFonts(main);
    expect(load).not.toHaveBeenCalled();
    await flush();
    expect(load).toHaveBeenCalledTimes(2);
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
    expect(load).toHaveBeenCalledTimes(2);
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
    expect(load).toHaveBeenCalledTimes(2);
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
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("播放頁：站內換頁時字型早就在了，直接用品牌字，不閃一下系統字", () => {
    check.mockReturnValue(true);
    const main = mountMain("story-play", "<img>");
    setComplete(main.querySelector("img")!, false);
    startDeferredBrandFonts(main);
    expect(main.dataset.brandFonts).toBe("ready");
    expect(load).not.toHaveBeenCalled();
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
