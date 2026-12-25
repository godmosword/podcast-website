import { scheduleWhenIdle } from "./schedule-idle";

/** 首圖一直載不到（斷線、檔案不在）時，最多等這麼久就去抓字型。 */
export const FIRST_IMAGE_WAIT_MS = 10_000;
const IDLE_TIMEOUT_MS = 1_200;
/** 標題與內文兩個中文字型檔，共約 1MB（app/layout.tsx 的 localFont）。 */
const BRAND_FONTS = ["400 1rem huninn", "700 1rem gensenRounded"];

function brandFontsLoaded(): boolean {
  return typeof document.fonts?.check === "function" && BRAND_FONTS.every((font) => document.fonts.check(font, "車"));
}

/** 等 `root` 裡第一張圖載完。用捕獲階段聽：播放器接手時會換掉骨架的 <img>，新的那張也算。 */
function afterFirstImage(root: HTMLElement, job: () => void): () => void {
  const image = root.querySelector("img");
  // 載入失敗的圖 complete 也是 true、寬度是 0：接著會退回 JPG，要繼續等。
  if (!image || (image.complete && image.naturalWidth > 0)) {
    job();
    return () => {};
  }
  const stop = () => {
    root.removeEventListener("load", go, true);
    window.clearTimeout(timer);
  };
  function go() {
    stop();
    job();
  }
  const timer = window.setTimeout(go, FIRST_IMAGE_WAIT_MS);
  root.addEventListener("load", go, true);
  return stop;
}

/**
 * 首屏先用系統字，瀏覽器閒下來才抓品牌中文字型，載好後在 <main> 標 `data-brand-fonts="ready"`
 * 切回去（樣式在 app/globals.css 的 data-deferred-brand-font 區塊）。
 * 故事播放頁多等一步：首圖載完才開始抓，兩個字型檔不跟首圖搶頻寬（PERF-01）。
 */
export function startDeferredBrandFonts(main: HTMLElement): () => void {
  let cancelled = false;
  const markReady = () => {
    if (!cancelled) main.dataset.brandFonts = "ready";
  };
  const loadBrandFonts = () => {
    if (typeof document.fonts?.load !== "function") {
      markReady();
      return;
    }
    // 載不到（離線）就留在系統字，下次進頁面再試。
    Promise.all(BRAND_FONTS.map((font) => document.fonts.load(font))).then(markReady, () => {});
  };

  if (main.dataset.deferredBrandFont !== "story-play") {
    const cancelIdle = scheduleWhenIdle(loadBrandFonts, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      cancelIdle();
    };
  }

  // 從別頁點進來時字型多半已經在了，直接用，不閃一下系統字。
  if (brandFontsLoaded()) {
    markReady();
    return () => {};
  }
  let cancelIdle = () => {};
  const cancelWait = afterFirstImage(main, () => {
    cancelIdle = scheduleWhenIdle(loadBrandFonts, IDLE_TIMEOUT_MS);
  });
  return () => {
    cancelled = true;
    cancelWait();
    cancelIdle();
  };
}
