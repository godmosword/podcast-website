/**
 * 新集的英文版有沒有跟上。命令列腳本不能引用 server-only 的 data/en/stories.ts，
 * 所以直接從原始碼讀 slug 與指紋；讀得對不對由 english-content.test.ts 和真的資料比對。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sourceHashOf } from "../../lib/i18n/source-hash";
import { getSubtitles } from "../../lib/story/subtitles";

/** missing：還沒寫英文；stale：寫過，但中文標題或字幕後來改了。 */
export type EnglishStatus = "ok" | "missing" | "stale";

const ENTRY = /^ {4}slug: "([^"]+)",$|^ {4}sourceHash: "([0-9a-f]{12})",$/gm;

/** slug → 審稿當時的中文指紋。 */
export function parseEnglishHashes(source: string): Map<string, string> {
  const hashes = new Map<string, string>();
  let slug: string | null = null;
  for (const [, nextSlug, hash] of source.matchAll(ENTRY)) {
    if (nextSlug) slug = nextSlug;
    else if (slug && hash) {
      hashes.set(slug, hash);
      slug = null;
    }
  }
  return hashes;
}

let cached: Map<string, string> | null = null;

export function englishHashes(): Map<string, string> {
  cached ??= parseEnglishHashes(readFileSync(join(process.cwd(), "data/en/stories.ts"), "utf8"));
  return cached;
}

/** 標題由呼叫端給：核准新集時，getStory() 還看不到官網清單外的集。 */
export function englishStatus(
  story: { slug: string; title: string },
  hashes: ReadonlyMap<string, string> = englishHashes(),
): EnglishStatus {
  const hash = hashes.get(story.slug);
  if (!hash) return "missing";
  return hash === sourceHashOf(story.title, getSubtitles(story.slug)) ? "ok" : "stale";
}
