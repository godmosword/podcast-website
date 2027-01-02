import { HOST_CHARACTER_IDS } from "@/data/characters";
import { getStory } from "@/data/content";
import { fill } from "@/lib/i18n/locale";
import { zh, type Dict } from "@/lib/i18n/zh";

export const CATALOG_EPISODE_TITLE_MAX = 10;

export type CatalogEpisodeOption = {
  slug: string;
  ep: number;
  title: string;
};

/** 超過 10 字、或截主標會讀不通時，改用手寫簡述。 */
const CATALOG_EPISODE_TITLE_BY_SLUG: Record<string, string> = {
  "ep-3": "不是第一名",
  "ep-13": "阿酷溫柔救援",
  "ep-18": "練習說再見",
  "ep-20": "阿尼的101任務",
  "ep-23": "第一次越大山",
  "ep-25": "雪山隧道闖關",
};

function characterCount(text: string): number {
  return [...text].length;
}

function headlineOf(title: string): string {
  return (title.split("｜")[0] ?? title).replace(/\s+/g, "");
}

/** 圖鑑下拉用的集數標題，最多 10 個字。 */
export function catalogEpisodeTitle(title: string, slug?: string): string {
  if (slug) {
    const curated = CATALOG_EPISODE_TITLE_BY_SLUG[slug];
    if (curated) return curated;
  }

  const headline = headlineOf(title);
  if (characterCount(headline) <= CATALOG_EPISODE_TITLE_MAX) {
    return headline;
  }

  return [...headline].slice(0, CATALOG_EPISODE_TITLE_MAX).join("");
}

export function catalogEpisodeLabel(option: CatalogEpisodeOption, dict: Dict = zh): string {
  return fill(dict.characters.episode, { ep: option.ep, title: option.title });
}

/**
 * 角色出場集數，依集數由小到大，略過沒有故事資料的 slug。
 * 標題會去掉空白並截成 10 字，只適合中文；英文版由 `englishEpisodesFor` 產生完整標題。
 */
export function catalogEpisodesFor(
  slugs: readonly string[],
): CatalogEpisodeOption[] {
  return slugs
    .map((slug) => getStory(slug))
    .filter((story): story is NonNullable<typeof story> => story != null)
    .sort((a, b) => a.ep - b.ep)
    .map((story) => ({
      slug: story.slug,
      ep: story.ep,
      title: catalogEpisodeTitle(story.title, story.slug),
    }));
}


type CatalogSortable = { id: string; appearsIn: readonly string[] };

function catalogRank(character: CatalogSortable): number {
  // 圖鑑最前面是主持人，依節目名「Bonbon & 馬米」排。
  const hostIndex = HOST_CHARACTER_IDS.indexOf(character.id);
  if (hostIndex >= 0) return hostIndex - HOST_CHARACTER_IDS.length;
  return catalogEpisodesFor(character.appearsIn)[0]?.ep ?? Infinity;
}

/**
 * 圖鑑卡片順序：主持人在前，其他依首次出場集數；同集維持名冊順序。
 * 回傳新陣列，不改動傳入的名冊。
 */
export function sortCatalogCharacters<T extends CatalogSortable>(
  characters: readonly T[],
): T[] {
  return characters
    .map((character, index) => ({ character, index, rank: catalogRank(character) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ character }) => character);
}
