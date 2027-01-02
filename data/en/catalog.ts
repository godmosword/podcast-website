import "server-only";
import { getRelated, getStories, getStory, type Story } from "@/data/content";
import type { CatalogEpisodeOption } from "@/lib/characters/character-catalog";
import {
  buildEnglishStories,
  englishEpisodesFor as episodesFor,
  nextEnglishStory,
  relatedEnglishStories,
} from "@/lib/i18n/en-stories";
import { englishSourceHash } from "@/lib/i18n/source-hash";
import { ENGLISH_STORIES } from "./stories";
import type { EnglishStoryEntry } from "./types";

/**
 * `/en` 唯一的故事來源：列表、篩選、相關故事、下一集、角色出場集數、sitemap 與 hreflang
 * 都從這裡取，不要在英文頁直接用 `data/content`。
 * 有 `server-only`，tsx 腳本不能 import；腳本要用的指紋在 `lib/i18n/source-hash.ts`。
 */
export function englishStories(): Story[] {
  return buildEnglishStories(getStories(), ENGLISH_STORIES);
}

export function englishStory(slug: string): Story | undefined {
  return englishStories().find((story) => story.slug === slug);
}

/** 單集頁的導讀、提問與大綱。 */
export function englishStoryEntry(slug: string): EnglishStoryEntry | undefined {
  return ENGLISH_STORIES.find((entry) => entry.slug === slug);
}

export function englishNextStory(slug: string): Story | undefined {
  return nextEnglishStory(englishStories(), slug);
}

export function englishRelatedStories(
  slug: string,
  limit = 3,
  excludeSlugs: readonly string[] = [],
): Story[] {
  const related = getRelated(slug, getStories().length, excludeSlugs);
  return relatedEnglishStories(englishStories(), related, limit);
}

export function englishEpisodesFor(appearsIn: readonly string[]): CatalogEpisodeOption[] {
  return episodesFor(englishStories(), appearsIn);
}

/** 中文在英文審定後改過的集數。擋英文批次上線，不擋中文。 */
export function staleEnglishStories(): string[] {
  return ENGLISH_STORIES.filter(
    (entry) => getStory(entry.slug) && entry.sourceHash !== englishSourceHash(entry.slug),
  ).map((entry) => entry.slug);
}
