import { COMMON_CHARS } from "@/app/fonts/brand/common-chars";
import { scheduleWhenIdle } from "./schedule-idle";

/** 首圖一直載不到（斷線、檔案不在）時，最多等這麼久就去抓字型。 */
export const FIRST_IMAGE_WAIT_MS = 10_000;
const IDLE_TIMEOUT_MS = 1_200;

export const BRAND_FONTS_STORAGE_KEY = "cheche:brand-fonts";
/** 第一次來、字型還沒下載過時掛在 <html>。 */
export const BRAND_FONTS_COLD_ATTRIBUTE = "data-brand-fonts-cold";
/**
 * 首次繪製前決定。12 秒後拿掉：頁面的 JS 沒跑起來時，讓瀏覽器自己去抓字型。
 * 遊戲頁的樣式不看這個標記，留到點去別頁時由 startDeferredBrandFonts 接手。
 */
export const BRAND_FONTS_INIT_SCRIPT = `try{if(localStorage.getItem("${BRAND_FONTS_STORAGE_KEY}")!=="1"){var h=document.documentElement;h.setAttribute("${BRAND_FONTS_COLD_ATTRIBUTE}","");setTimeout(function(){if(!document.querySelector("main[data-game-id]"))h.removeAttribute("${BRAND_FONTS_COLD_ATTRIBUTE}")},12000)}}catch(e){}`;

const BODY_FONT = "400 1rem huninn";
const DISPLAY_FONT = "700 1rem gensenRounded";
/** 用標題字型的字：換字前是 globals.css 的 gensenRounded Fallback 或記號 brand-display。 */
const DISPLAY_STACK = /gensenRounded|brand-display/;

type FontText = readonly [font: string, text: string];

/** 只看樣式、不逼瀏覽器先排版：捲到才排的區塊（content-visibility: auto）也算有顯示。 */
function isRendered(element: Element): boolean {
  // iOS 17.3 以前沒有 checkVisibility：至少別把 <script> 裡的字算進來。
  return element.checkVisibility?.() ?? !element.closest("script, style, noscript, template");
}

/**
 * 整頁的字，分成內文與標題。字型切成很多段（app/fonts/brand），帶著字去問，瀏覽器才知道要抓哪幾段。
 * 收起的選單不算，換好字之後由 loadCommonFonts 補齊。
 */
function pageText(): FontText[] {
  const body = new Set<string>();
  const display = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent ?? "";
    const parent = walker.currentNode.parentElement;
    if (!parent || !text.trim() || !isRendered(parent)) continue;
    const target = DISPLAY_STACK.test(getComputedStyle(parent).fontFamily) ? display : body;
    for (const char of text) target.add(char);
  }
  return [
    [BODY_FONT, [...body].join("")],
    [DISPLAY_FONT, [...display].join("")],
  ];
}

function brandFontsLoaded(): boolean {
  return typeof document.fonts?.check === "function" && pageText().every(([font, text]) => document.fonts.check(font, text));
}

/**
 * 這一頁換好字之後，在背景把全站會用到的段抓齊：接著點別頁、開選單、換字幕時字型都在，不會閃一下系統字。
 * 抓齊了才記成「來過」；中途離開，下次照第一次來處理。
 */
function loadCommonFonts(): void {
  if (typeof document.fonts?.load !== "function") return;
  Promise.all([
    document.fonts.load(BODY_FONT, COMMON_CHARS.huninn),
    document.fonts.load(DISPLAY_FONT, COMMON_CHARS.gensen),
  ])
    .then(() => {
      document.documentElement.removeAttribute(BRAND_FONTS_COLD_ATTRIBUTE);
      localStorage.setItem(BRAND_FONTS_STORAGE_KEY, "1");
    })
    .catch(() => {
      // 斷線，或隱私模式寫不進去：下次再抓。
    });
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

/** 等第一屏的圖都有結果（載好或失敗）。 */
function afterFirstScreenImages(job: () => void): () => void {
  const waiting = [...document.images].filter((image) => {
    const box = image.getBoundingClientRect();
    return !image.complete && box.width > 0 && box.top < window.innerHeight && box.bottom > 0;
  });
  if (waiting.length === 0) {
    job();
    return () => {};
  }
  const stop = () => {
    document.removeEventListener("load", check, true);
    document.removeEventListener("error", check, true);
    window.clearTimeout(timer);
  };
  function go() {
    stop();
    job();
  }
  function check() {
    if (waiting.every((image) => image.complete || !image.isConnected)) go();
  }
  const timer = window.setTimeout(go, FIRST_IMAGE_WAIT_MS);
  document.addEventListener("load", check, true);
  document.addEventListener("error", check, true);
  return stop;
}

/** 等瀏覽器閒下來、第一屏的圖也到了。 */
function afterIdleAndFirstScreenImages(job: () => void): () => void {
  let cancelWait = () => {};
  const cancelIdle = scheduleWhenIdle(() => {
    cancelWait = afterFirstScreenImages(job);
  }, IDLE_TIMEOUT_MS);
  return () => {
    cancelIdle();
    cancelWait();
  };
}

/**
 * 先用系統字，圖片到了才抓品牌中文字型，抓齊後一次換好，字型不跟圖片搶頻寬（PERF-01、PERF-04）。樣式在 app/globals.css。
 * - 有 `<main data-deferred-brand-font>` 的頁面每次都這樣做，載好標 `data-brand-fonts="ready"`。
 * - 其他頁面只在第一次來時這樣做；回訪時字型已在瀏覽器裡，直接用。
 * - 遊戲頁直接用品牌字，只在背景補齊常用段；消消樂用專屬子集，什麼都不抓。
 */
export function startDeferredBrandFonts(main: HTMLElement | null): () => void {
  const gameId = document.querySelector<HTMLElement>("main[data-game-id]")?.dataset.gameId;
  if (gameId === "candy-match") return () => {};
  if (gameId) return afterIdleAndFirstScreenImages(loadCommonFonts);
  const root = document.documentElement;
  if (!main && !root.hasAttribute(BRAND_FONTS_COLD_ATTRIBUTE)) return scheduleWhenIdle(loadCommonFonts, IDLE_TIMEOUT_MS);

  let cancelled = false;
  let cancelWait = () => {};
  let cancelIdle = () => {};
  const markReady = () => {
    if (cancelled) return;
    if (main) main.dataset.brandFonts = "ready";
    root.removeAttribute(BRAND_FONTS_COLD_ATTRIBUTE);
    cancelIdle = scheduleWhenIdle(loadCommonFonts, IDLE_TIMEOUT_MS);
  };
  const loadBrandFonts = () => {
    if (typeof document.fonts?.load !== "function") {
      markReady();
      return;
    }
    // 載不到（離線）就留在系統字，下次進頁面再試。
    Promise.all(pageText().map(([font, text]) => document.fonts.load(font, text))).then(markReady, () => {});
  };

  const storyPlay = main?.dataset.deferredBrandFont === "story-play";
  // 從別頁點進來時字型多半已經在了，直接用，不閃一下系統字。
  if (storyPlay && brandFontsLoaded()) {
    markReady();
  } else if (storyPlay) {
    cancelWait = afterFirstImage(main, () => {
      cancelIdle = scheduleWhenIdle(loadBrandFonts, IDLE_TIMEOUT_MS);
    });
  } else {
    cancelWait = afterIdleAndFirstScreenImages(loadBrandFonts);
  }
  return () => {
    cancelled = true;
    cancelWait();
    cancelIdle();
  };
}
