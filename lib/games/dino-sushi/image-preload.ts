/**
 * 壽司屋素材預載（看板 3-2）。
 *
 * 店面、食材與多多貼紙共約 1.6 MB。以前標題頁一掛上就全部開抓；現在等標題封面載完才抓
 * （components/games/useDinoSushiPreload）。孩子先按開始就立刻抓，而且進廚房第一屏要用的圖
 * 沒好不進廚房（最多等 PRELOAD_MAX_WAIT_MS，不會卡在標題頁）；其餘的圖在背景繼續抓。
 */

/** 按了開始、素材還沒好時最多等多久。過了就照樣進廚房，圖晚一點補上。 */
export const PRELOAD_MAX_WAIT_MS = 2_500;

/** 標題封面一直沒載完（壞掉或轉檔卡住）時，掛上後最晚多久就不等它。 */
export const PRELOAD_COVER_FALLBACK_MS = 4_000;

export type ImagePreload = {
  /** 開始抓；已經開始就什麼都不做。 */
  start(): void;
  /** 進廚房必要的圖全部解碼完（壞掉的圖也算完）；卸載時也會結束，但不算好。 */
  ready(): Promise<void>;
  isReady(): boolean;
  /** 卸載時取消還沒下載完的圖。 */
  dispose(): void;
};

export type ImagePreloadSources = {
  /** 進廚房第一屏要用的：沒好不進廚房。 */
  essential: readonly string[];
  /** 晚點才會用到的：一起開抓，但不等。 */
  extra?: readonly string[];
};

/** 圖片解碼完或壞掉都算結束；沒有 decode() 的舊瀏覽器退回等 load／error。 */
function settled(img: HTMLImageElement): Promise<void> {
  if (typeof img.decode === "function") return img.decode().catch(() => undefined);
  if (img.complete) return Promise.resolve();
  return new Promise((resolve) => {
    img.onload = () => resolve();
    img.onerror = () => resolve();
  });
}

function load(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  return img;
}

export function createImagePreload({ essential, extra = [] }: ImagePreloadSources): ImagePreload {
  let images: HTMLImageElement[] | null = null;
  let done = false;
  let disposed = false;
  let resolveReady: () => void = () => {};
  const readyPromise = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });

  return {
    start() {
      if (images || disposed || typeof Image === "undefined") return;
      // 必要的先發出去；解碼完才算好，進廚房時圖已經可以直接畫，不會閃一下。
      const needed = essential.map(load);
      images = [...needed, ...extra.map(load)];
      void Promise.all(needed.map(settled)).then(() => {
        if (disposed) return;
        done = true;
        resolveReady();
      });
    },
    ready: () => readyPromise,
    isReady: () => done,
    dispose() {
      disposed = true;
      for (const img of images ?? []) img.src = "";
      // 還在等的人不要一直掛著（isReady 仍是 false）。
      resolveReady();
    },
  };
}

/** 按下開始時：順便開始抓，等素材好或等滿上限，先到的那個為準。 */
export function waitForPreload(preload: ImagePreload, maxWaitMs = PRELOAD_MAX_WAIT_MS): Promise<"ready" | "timeout"> {
  preload.start();
  if (preload.isReady()) return Promise.resolve("ready");
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), maxWaitMs);
    void preload.ready().then(() => {
      clearTimeout(timer);
      resolve("ready");
    });
  });
}
