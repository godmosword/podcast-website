/** 手機橫放：跟播放器（#458）和各 CSS 檔的 `@media` 同一條斷點，改一邊要一起改。 */
export const PHONE_LANDSCAPE_QUERY =
  "(orientation: landscape) and (max-height: 499px) and (min-width: 560px)";

export function isPhoneLandscape(): boolean {
  return typeof window !== "undefined" && (window.matchMedia?.(PHONE_LANDSCAPE_QUERY).matches ?? false);
}
