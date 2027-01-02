import "server-only";
import type { Story } from "@/data/content";
import type { CatalogCharacter } from "@/components/characters/CharacterCard";
import {
  breadcrumbListJsonLd,
  characterCreativeWorkJsonLd,
  podcastEpisodeJsonLd,
  podcastSeriesJsonLd,
  type FaqItem,
} from "@/lib/geo/json-ld";
import { STATIC_PAGE_MODIFIED_DATES } from "@/lib/page-freshness";
import { getSiteUrl } from "@/lib/site-url";
import { EN_HOME, EN_SITE_NAME, EN_STORIES } from "./site";
import type { EnglishStoryEntry } from "./types";

/**
 * 英文頁的結構化資料（計畫附錄 E2、E7）。網頁的 `inLanguage` 是 `en`；
 * 節目、單集與音檔仍是中文，沿用中文版的 `@id`，不另外宣告一個節目。
 */
type JsonLdNode = Record<string, unknown>;

const SERIES_NAME = `${EN_SITE_NAME} (車車遊樂園)`;

export function englishSeriesJsonLd(): JsonLdNode {
  return {
    ...podcastSeriesJsonLd(),
    name: SERIES_NAME,
    description: EN_HOME.description,
    genre: "Kids",
  };
}

export function englishEpisodePageJsonLd(
  story: Story,
  entry: EnglishStoryEntry,
  description: string,
): JsonLdNode {
  const url = `${getSiteUrl()}/en/story/${story.slug}`;
  const { "@context": context, associatedMedia, partOfSeries, ...episode } = podcastEpisodeJsonLd(story);
  const media = (Array.isArray(associatedMedia) ? associatedMedia : [associatedMedia]) as JsonLdNode[];
  return {
    "@context": context,
    "@type": "WebPage",
    "@id": url,
    url,
    name: entry.title,
    description,
    inLanguage: "en",
    dateModified: entry.reviewedOn,
    mainEntity: {
      ...episode,
      name: entry.title,
      alternateName: story.title,
      description: entry.blurb,
      associatedMedia: media.map((item) =>
        item.encodingFormat === "text/vtt" ? { ...item, name: "Full transcript (in Chinese)" } : item,
      ),
      partOfSeries: { ...(partOfSeries as JsonLdNode), name: SERIES_NAME },
    },
  };
}

export function englishCharactersJsonLd(characters: readonly CatalogCharacter[]): JsonLdNode {
  const url = `${getSiteUrl()}/en/characters`;
  const work = characterCreativeWorkJsonLd([...characters]);
  return {
    ...work,
    "@id": `${url}#creative-work`,
    name: `Original characters of ${EN_SITE_NAME}`,
    description: `Meet the original characters of ${EN_SITE_NAME}: their personalities, vehicles, and stories.`,
    url,
    dateModified: STATIC_PAGE_MODIFIED_DATES["/en/characters"],
    inLanguage: "en",
    isPartOf: { ...(work.isPartOf as JsonLdNode), name: SERIES_NAME },
    character: (work.character as JsonLdNode[]).map((node, index) => {
      const { id, vehicle, personality, zhName } = characters[index]!;
      return {
        ...node,
        "@id": `${url}#${id}`,
        ...(zhName ? { alternateName: zhName } : {}),
        description: `${vehicle}. ${personality}`,
        url: `${url}#${id}`,
      };
    }),
  };
}

export const ENGLISH_CHARACTER_FAQS: FaqItem[] = [
  {
    question: `Who are the characters in ${EN_SITE_NAME}?`,
    answer:
      "Our hosts, Bonbon and Mami, plus a whole crew of cars with personalities of their own, like a street sweeper, an ambulance, and an excavator.",
  },
  {
    question: "Which stories is each character in?",
    answer: `If a character's stories have English guides, you'll find them on the character's card. You can also filter ${EN_STORIES.title} by vehicle or theme.`,
  },
  {
    question: "How can my child get to know the characters?",
    answer:
      "Start with a story, so your child can hear how each character talks and acts. Then come back to this page together, look at the pictures, and match each character to its vehicle.",
  },
];

export function englishBreadcrumbJsonLd(trail: readonly { name: string; path: string }[]): JsonLdNode {
  return breadcrumbListJsonLd([
    { name: EN_SITE_NAME, url: "/en" },
    ...trail.map(({ name, path }) => ({ name, url: path })),
  ]);
}
