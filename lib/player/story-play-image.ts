import type { Story } from "@/data/content";
import { markedImage } from "../marked-image";
import { pad2, storyCoverPath } from "../story/story-utils";
import { modernRasterPaths, type ModernRasterPaths } from "../modern-image-src";

const STORY_COVER_RE = /\/stories\/[^/]+\/(?:marked\/)?01\.jpe?g$/i;
const STORY_PLAY_RE = /\/stories\/[^/]+\/(?:marked\/)?\d{2}\.jpe?g$/i;

function storyRasterPath(src: string): string {
  return src.split("?")[0] ?? "";
}

/** 封面 01.jpg：部分 shell／SW extras 仍只加封面現代格式。 */
export function isStoryCoverRaster(src: string): boolean {
  return STORY_COVER_RE.test(storyRasterPath(src));
}

/** 播放頁插圖（01.jpg 與後續幕）都有預生成 AVIF／WebP。 */
export function isStoryPlayRaster(src: string): boolean {
  return STORY_PLAY_RE.test(storyRasterPath(src));
}

export function storyPlayImageSources(src: string): ModernRasterPaths {
  return modernRasterPaths(src);
}

/** 手機版封面的寬度：手機上圖最寬約 430px，960 在 3 倍螢幕仍有兩倍多的像素。 */
export const STORY_COVER_MOBILE_WIDTH = 960;

/** 手機（直放或橫放）拿 `01-mobile.avif`，其他拿原尺寸。兩條互補，改一條要一起改。 */
export const STORY_COVER_MOBILE_MEDIA = "(max-width: 599px), (max-height: 499px)";
const STORY_COVER_FULL_MEDIA = "(min-width: 600px) and (min-height: 500px)";

/** 封面的手機版；後續幕沒有（只有首圖會擋住開場）。檔案由 scripts/lib/lcp-image-optimize.ts 產生。 */
export function storyCoverMobileAvif(src: string): string | null {
  return isStoryCoverRaster(src) ? src.replace(/\.jpe?g$/i, "-mobile.avif") : null;
}

export type StoryPlayCoverPreload = { href: string; type: "image/avif"; media?: string };

/**
 * 播放頁的插圖，依頁序。中英播放頁共用，傳中文集數。
 *
 * 單圖集：有即時字幕時只需一張封面（字幕獨立跑時間軸）；
 * 沒字幕時用句數複製封面，靠 captions 翻「頁」。
 */
export function storyPlayImages(
  story: Pick<Story, "slug" | "pageCount" | "captions">,
  hasSubtitles: boolean,
): string[] {
  const cover = storyCoverPath(story.slug);
  const paths =
    story.pageCount > 1
      ? Array.from({ length: story.pageCount }, (_, i) => `/stories/${story.slug}/${pad2(i + 1)}.jpg`)
      : Array.from(
          { length: hasSubtitles ? 1 : Math.max(1, story.captions?.length ?? story.pageCount) },
          () => cover,
        );
  return paths.map(markedImage);
}

/** 播放頁第一張插圖的預載：讓手機在解析 HTML 時就開始抓封面。條件要跟 <picture> 一致，否則會抓兩張。 */
export function storyPlayCoverPreloads(src: string | undefined): StoryPlayCoverPreload[] {
  if (!src || !isStoryPlayRaster(src)) return [];
  const full: StoryPlayCoverPreload = { href: storyPlayImageSources(src).avif, type: "image/avif" };
  const mobile = storyCoverMobileAvif(src);
  if (!mobile) return [full];
  return [
    { href: mobile, type: "image/avif", media: STORY_COVER_MOBILE_MEDIA },
    { ...full, media: STORY_COVER_FULL_MEDIA },
  ];
}

/** LRU 保護清單：正在播的音檔與插圖路徑。不代表立刻下載。 */
export function storyPlaybackProtectUrls(
  audio: string,
  images: readonly string[],
): string[] {
  const extras = images.flatMap((src) => {
    if (!isStoryPlayRaster(src)) return [];
    const paths = modernRasterPaths(src);
    const mobile = storyCoverMobileAvif(src);
    return [paths.avif, paths.webp, ...(mobile ? [mobile] : [])];
  });
  return [audio, ...images, ...extras];
}

/**
 * CACHE_STORY idle queue：current±1 已由播放器 picture 載入。
 * 其餘只排 AVIF，避免 JPG+AVIF 雙抓，也不主動抓完整 MP3。
 */
export function storyIdleCacheUrls(
  images: readonly string[],
  currentPage = 0,
): string[] {
  return images.flatMap((src, index) => {
    if (Math.abs(index - currentPage) <= 1) return [];
    if (!isStoryPlayRaster(src)) return [];
    return [storyPlayImageSources(src).avif];
  });
}
