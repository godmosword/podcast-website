import { isEnglishSiteVisible } from "../../data/en/release";

/**
 * 正式站還沒開放英文版時，`/en/*` 轉到對應的中文頁。
 *
 * 用 307 不用 308：308 會被瀏覽器長期記住，開放後去過的人仍會被帶走。
 * 開關打開後這組規則就拿掉；回滾時再出現，走的是上線前已經測過的路。
 * 對應表與 `counterpartPath` 相同，多一條播放頁。
 */
export function englishClosedRedirects(
  englishVisible: boolean = isEnglishSiteVisible(),
): { source: string; destination: string; permanent: false }[] {
  if (englishVisible) return [];
  return [
    { source: "/en/:page(stories|characters|about)", destination: "/:page", permanent: false },
    { source: "/en/story/:slug", destination: "/story/:slug", permanent: false },
    { source: "/en/story/:slug/play", destination: "/story/:slug/play", permanent: false },
    // 其餘一律回中文首頁，含 `/en` 本身。
    { source: "/en/:rest*", destination: "/", permanent: false },
  ];
}
