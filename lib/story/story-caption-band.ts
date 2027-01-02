/**
 * 播放器有沒有字幕可顯示（逐句字幕或場景字幕）。
 * 有的話桌機／平板橫放會在插圖下讓出字幕帶（StoryPlayer.module.css 的 data-captions）；
 * 載入前的骨架也要照同一個規則讓，播放器接手時插圖才不會縮一截。
 */
export function hasStoryCaptionContent(
  subtitles: readonly unknown[] | null | undefined,
  captions: readonly string[] | null | undefined,
): boolean {
  if (Array.isArray(subtitles) && subtitles.length > 0) return true;
  return captions?.some((line) => line.trim().length > 0) ?? false;
}

/** 播放器第一次畫面的字幕帶：字級預設 md（偏好掛載後才讀），沒有字幕就不讓。 */
export function initialCaptionBand(
  subtitles: readonly unknown[] | null | undefined,
  captions: readonly string[] | null | undefined,
): "md" | "off" {
  return hasStoryCaptionContent(subtitles, captions) ? "md" : "off";
}
