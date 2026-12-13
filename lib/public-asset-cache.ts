/**
 * `public/` 裡可被換掉的音檔與圖片。
 * 檔名沒有內容雜湊，所以不用 immutable；瀏覽器可先用快取，過期後背景再驗證。
 * `/_next/static` 的雜湊檔由 Next 自己設一年 immutable，這裡不碰。
 * HTML、動態路由、RSS、逐字稿也不走這組。
 */

/** 圖片：7 天內直接用快取，之後 30 天可先顯示舊的並在背景更新。 */
export const PUBLIC_IMAGE_CACHE_CONTROL =
  "public, max-age=604800, stale-while-revalidate=2592000";

/**
 * 音檔網址會寫進已發佈的 RSS enclosure，同一路徑可能被換檔。
 * 快取比圖片短：1 天內直接用，之後 7 天可先播舊的並在背景更新。
 */
export const PUBLIC_AUDIO_CACHE_CONTROL =
  "public, max-age=86400, stale-while-revalidate=604800";

const IMAGE_EXT = /\.(?:jpg|jpeg|png|avif|webp|svg)$/i;
const AUDIO_EXT = /\.mp3$/i;

/** 只對 public 靜態音檔／圖片回傳 Cache-Control；其他路徑回 null。 */
export function publicAssetCacheControl(pathname: string): string | null {
  const path = (pathname.split("?")[0] ?? pathname).split("#")[0] ?? pathname;
  if (path.startsWith("/_next/")) return null;
  if (AUDIO_EXT.test(path)) return PUBLIC_AUDIO_CACHE_CONTROL;
  if (IMAGE_EXT.test(path)) return PUBLIC_IMAGE_CACHE_CONTROL;
  return null;
}
