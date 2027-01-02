/**
 * 單集頁可收合的劇情文字。
 * 有場景字幕時沿用「故事大綱」（每幕一句，不是完整逐字稿）。
 * 沒有場景字幕時，從音檔逐字稿抽出「重點場景」，不使用模板大綱，
 * 也不把這些片段標成完整逐字稿。
 */

export const SCENE_OUTLINE_LABEL = "故事大綱";
export const HIGHLIGHT_SCENE_LABEL = "重點場景";
export const HIGHLIGHT_SCENE_NOTE =
  "下面挑了幾個重點片段，方便先看這一集在說什麼。完整內容請一起聽故事。";

const TARGET_CHARS = 48;
const MIN_CHARS = 16;
const MAX_SCENES = 10;

function charCount(text: string): number {
  return Array.from(text).length;
}

/** 把碎句接成可讀片段，再沿時間軸均勻留下最多十句。 */
export function highlightScenesFromCues(
  cues: readonly { t: number; text: string }[],
): string[] {
  const beats: string[] = [];
  let buf = "";
  for (const cue of cues) {
    const piece = cue.text.replace(/\s+/g, "").trim();
    if (!piece) continue;
    buf += piece;
    const ended = /[。！？]$/.test(buf);
    if (ended || charCount(buf) >= TARGET_CHARS) {
      if (charCount(buf) >= MIN_CHARS) beats.push(buf);
      buf = "";
    }
  }
  if (charCount(buf) >= MIN_CHARS) beats.push(buf);
  return spreadBeats(beats, MAX_SCENES);
}

function spreadBeats(beats: readonly string[], max: number): string[] {
  if (beats.length <= max) return [...beats];
  const picked: string[] = [];
  for (let i = 0; i < max; i += 1) {
    const index = Math.round((i * (beats.length - 1)) / (max - 1));
    const line = beats[index];
    if (!line || picked[picked.length - 1] === line) continue;
    picked.push(line);
  }
  return picked;
}

export type StoryDetailOutline =
  | { kind: "captions"; lines: string[] }
  | { kind: "highlights"; lines: string[] }
  | { kind: "none" };

/** 單集頁大綱：場景字幕優先；沒有才用逐字稿重點；絕不套模板句。 */
export function storyDetailOutline(input: {
  captions?: readonly string[] | null;
  cues?: readonly { t: number; text: string }[] | null;
}): StoryDetailOutline {
  const captions = (input.captions ?? [])
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (captions.length > 0) return { kind: "captions", lines: captions };
  const lines = highlightScenesFromCues(input.cues ?? []);
  if (lines.length === 0) return { kind: "none" };
  return { kind: "highlights", lines };
}
