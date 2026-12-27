/** 留言審核確認頁的路徑；網址參數帶簽章，拿到網址就能審核。 */
const SIGNED_LINK_PATH = /\/feedback\/moderate\/?(?:[?#]|$)/;

/**
 * Vercel Analytics 送出前的最後一關：它會送完整網址（含參數）。
 * 審核確認頁的事件整筆丟掉，不只去掉參數：這頁只有審核者會開，沒有要統計的東西。
 */
export function dropSignedLinkEvents<T extends { url: string }>(event: T): T | null {
  return SIGNED_LINK_PATH.test(event.url) ? null : event;
}
