import { createHash } from "node:crypto";
import { getStory } from "@/data/content";
import { getSubtitles } from "@/lib/story/subtitles";

/**
 * 中文標題加字幕文字的指紋。不含時間軸：只調字幕時間不影響英文導讀，不必重審。
 */
export function sourceHashOf(title: string, subtitles: readonly { text: string }[] | null): string {
  const source = JSON.stringify([title, (subtitles ?? []).map((cue) => cue.text)]);
  return createHash("sha256").update(source).digest("hex").slice(0, 12);
}

/** 審稿時要記下的指紋；集數不存在就丟錯，避免記到空資料。 */
export function englishSourceHash(slug: string): string {
  const story = getStory(slug);
  if (!story) throw new Error(`找不到 ${slug}，無法產生英文審稿指紋。`);
  return sourceHashOf(story.title, getSubtitles(slug));
}
