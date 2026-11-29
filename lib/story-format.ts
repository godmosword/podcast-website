import type { Story } from "@/data/content";

/**
 * 單圖集：只有 Apple 封面一張圖、聽的時候跟著字幕走。插圖製作暫停期間照常上架，
 * 但要讓家長在點進去之前就知道「沒有翻頁繪本」。和繪本頁（`isPictureBookStory`）
 * 用同一條界線：pageCount > 1 才算有多張插圖。
 */
export const COVER_ONLY_LABEL = "封面＋字幕";

export function isCoverOnlyStory(story: Pick<Story, "pageCount">): boolean {
  return story.pageCount <= 1;
}
