import type { Story } from "@/data/content";
import type { EnglishStoryEntry } from "@/data/en/types";
import { episodeFinderTheme, episodeFinderThemes, STORY_FINDER_THEMES } from "@/data/episode-themes";
import type { CatalogEpisodeOption } from "@/lib/characters/character-catalog";
import { en } from "./en";
import { displayLabel } from "./i18n";

/**
 * 把中文集數與英文文案組成英文故事。純函式，資料由 `data/en/catalog.ts` 帶進來，
 * 所以英文稿還是空的時候也測得到規則。
 */

const ENGLISH_AGE_RANGE = "Ages 3–7";

/**
 * 共用元件吃的仍是 `Story`，裡面的文字換成英文。
 *
 * 欄位逐一列出，不用 `...zh` 展開：展開的話，之後中文多一個文字欄位，
 * 英文頁就會默默冒出中文。`vehicle` 留中文 key，篩選與圖示要用，顯示時再經字典轉。
 */
function toEnglishStory(zh: Story, entry: EnglishStoryEntry): Story {
  const theme = episodeFinderTheme(zh.slug);
  return {
    kind: "story",
    slug: zh.slug,
    ep: zh.ep,
    date: zh.date,
    emoji: zh.emoji,
    color: zh.color,
    vehicle: zh.vehicle,
    audio: zh.audio,
    pageCount: zh.pageCount,
    title: entry.title,
    summary: entry.blurb,
    ageRange: ENGLISH_AGE_RANGE,
    // 中文細標籤（守信用、負責）不翻，改顯示英文主題名。
    tags: theme ? [displayLabel(en.themes, theme)] : [],
    reflectionPrompt: { child: entry.questions[0], parentFollowUp: entry.forParents },
    ...(zh.duration ? { duration: zh.duration } : {}),
    ...(zh.characterIds ? { characterIds: zh.characterIds } : {}),
    ...(entry.familyActivity ? { familyActivity: entry.familyActivity } : {}),
    ...(entry.parentGuide ? { parentGuide: entry.parentGuide } : {}),
  };
}

/** 中文目錄與英文文案的交集，由新到舊。只有其中一邊的集數不會出現。 */
export function buildEnglishStories(
  zhStories: readonly Story[],
  entries: readonly EnglishStoryEntry[],
): Story[] {
  const entryBySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  return zhStories
    .flatMap((story) => {
      const entry = entryBySlug.get(story.slug);
      return entry ? [toEnglishStory(story, entry)] : [];
    })
    .sort((a, b) => b.ep - a.ep);
}

/** 下一集：由新到舊的下一筆，跳過沒有英文的集數。 */
export function nextEnglishStory(stories: readonly Story[], slug: string): Story | undefined {
  const index = stories.findIndex((story) => story.slug === slug);
  return index < 0 ? undefined : stories[index + 1];
}

/** 中文版算出來的相關集數裡，有英文的那幾集。`related` 要傳夠長的清單，才補得滿。 */
export function relatedEnglishStories(
  stories: readonly Story[],
  related: readonly Story[],
  limit = 3,
): Story[] {
  return related
    .flatMap((zh) => stories.find((story) => story.slug === zh.slug) ?? [])
    .slice(0, limit);
}

/** 篩選器只列目前有故事的主題，順序同中文版。值仍是中文 key，網址參數可以共用。 */
export function englishThemes(stories: readonly Story[]): string[] {
  const present = new Set(stories.flatMap((story) => episodeFinderThemes(story.slug)));
  return STORY_FINDER_THEMES.filter((theme) => present.has(theme));
}

export function englishVehicles(stories: readonly Story[]): string[] {
  return [...new Set(stories.map((story) => story.vehicle))];
}

/** 角色卡的集數選單：有英文的出場集數，標題完整不截字。 */
export function englishEpisodesFor(
  stories: readonly Story[],
  appearsIn: readonly string[],
): CatalogEpisodeOption[] {
  return stories
    .filter((story) => appearsIn.includes(story.slug))
    .sort((a, b) => a.ep - b.ep)
    .map(({ slug, ep, title }) => ({ slug, ep, title }));
}
