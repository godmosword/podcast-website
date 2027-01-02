import type { Character } from "@/data/characters";
import { GAMES, type GameMeta } from "@/data/games";
import type { Story } from "@/data/content";
import type { Playground } from "@/data/playgrounds";
import { storyDateModified } from "@/data/story-dates";
import { CHANNEL_DESCRIPTION, CHANNEL_TITLE } from "@/lib/feed-constants";
import { siteRssUrl } from "@/lib/feed";
import { STATIC_PAGE_MODIFIED_DATES } from "@/lib/page-freshness";
import { platformShowUrls } from "@/lib/platforms";
import { visibleSocials, LINKTREE_URL } from "@/lib/social";
import { PARENT_ARTICLE_AUTHOR } from "@/lib/parents/parent-articles";
import {
  collectionDescription,
  collectionPath,
  type ResolvedCollection,
} from "@/lib/play-map/playground-collections";
import {
  playgroundDetailDescription,
  playgroundDetailUrl,
} from "@/lib/play-map/playground-detail";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/site-url";
import { storyDescription } from "@/lib/story/story-metadata";
import { storyDisplayTitle } from "@/lib/story/story-title";
import { storyAudioUrl, storyCoverPath } from "@/lib/story/story-utils";
import { hasTranscriptVtt } from "@/lib/story/transcript";

const AUTHORS = ["Bonbon", "馬米"];
const LANGUAGE = "zh-Hant";

export type FaqItem = {
  question: string;
  answer: string;
};

function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 將 RSS duration（MM:SS 或 H:MM:SS）轉 ISO 8601 duration；無法解析則 null */
function durationToIso8601(duration: string): string | null {
  const parts = duration.trim().split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || !Number.isInteger(n) || n < 0)) {
    return null;
  }

  let hInput = 0;
  let mInput = 0;
  let sInput = 0;

  if (parts.length === 2) {
    // MM:SS —— 分鐘可超過 59（例如 90:00），僅秒需 < 60
    [mInput, sInput] = parts;
    if (sInput > 59) return null;
  } else if (parts.length === 3) {
    [hInput, mInput, sInput] = parts;
    if (sInput > 59 || mInput > 59) return null;
  } else {
    return null;
  }

  const total = hInput * 3600 + mInput * 60 + sInput;
  if (total <= 0) return null;

  // 正規化為 H/M/S，避免 MM:SS 溢位造成非標準輸出
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  const chunks: string[] = ["PT"];
  if (h > 0) chunks.push(`${h}H`);
  if (m > 0) chunks.push(`${m}M`);
  if (s > 0) chunks.push(`${s}S`);
  if (chunks.length === 1) return null;

  return chunks.join("");
}

export function siteIdentityJsonLd(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: CHANNEL_TITLE,
        url: siteUrl,
        logo: absoluteUrl("/icon-512.png"),
        sameAs: [
          ...new Set([
            ...visibleSocials()
              .map((social) => social.url)
              .filter((url) => url.startsWith("https://")),
            LINKTREE_URL,
            ...platformShowUrls(),
          ]),
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: CHANNEL_TITLE,
        description: CHANNEL_DESCRIPTION,
        url: siteUrl,
        inLanguage: LANGUAGE,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export type BlogPostingInput = {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  image?: string;
};

/** 育兒文章、旅遊文章與電子報共用的文章結構化資料。 */
export function blogPostingJsonLd(
  input: BlogPostingInput,
): Record<string, unknown> {
  const pageUrl = absoluteUrl(input.path);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${pageUrl}#article`,
    headline: input.headline,
    description: input.description,
    url: pageUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    datePublished: input.datePublished,
    image: absoluteUrl(input.image ?? DEFAULT_OG_IMAGE),
    inLanguage: LANGUAGE,
    author: {
      "@type": "Person",
      name: PARENT_ARTICLE_AUTHOR.name,
      url: PARENT_ARTICLE_AUTHOR.profileUrl,
    },
    publisher: { "@id": `${getSiteUrl()}/#organization` },
  };
}

/** 首頁 PodcastSeries 結構化資料（對齊 /feed.xml） */
export function podcastSeriesJsonLd(): Record<string, unknown> {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    "@id": `${siteUrl}/#podcast-series`,
    name: CHANNEL_TITLE,
    description: CHANNEL_DESCRIPTION,
    url: siteUrl,
    webFeed: siteRssUrl(),
    image: absoluteUrl("/mascot.png"),
    inLanguage: LANGUAGE,
    genre: "兒童",
    author: AUTHORS.map((name) => ({
      "@type": "Person",
      name,
    })),
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    sameAs: platformShowUrls(),
  };
}

/** 繪本列表的 ItemList。順序就是頁面上的順序（阿尼在第一則）。 */
export function pictureBookListJsonLd(
  stories: readonly Story[],
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "繪本故事",
    description: "車車遊樂園可以左右翻頁的繪本故事",
    url: `${siteUrl}/picture-books`,
    numberOfItems: stories.length,
    itemListElement: stories.map((story, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: storyDisplayTitle(story),
      url: `${siteUrl}/story/${story.slug}`,
    })),
  };
}

/** 單集 PodcastEpisode 結構化資料 */
export function podcastEpisodeJsonLd(story: Story): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/story/${story.slug}`;
  const coverUrl = absoluteUrl(storyCoverPath(story.slug));
  const audioUrl = absoluteUrl(storyAudioUrl(story.slug, story.audio));
  const timeRequired = story.duration ? durationToIso8601(story.duration) : null;
  const transcriptMedia = hasTranscriptVtt(story)
    ? {
        "@type": "MediaObject",
        name: "完整逐字稿",
        contentUrl: `${pageUrl}/transcript.vtt`,
        encodingFormat: "text/vtt",
        inLanguage: "zh-TW",
      }
    : null;

  return {
    "@context": "https://schema.org",
    "@type": "PodcastEpisode",
    "@id": `${pageUrl}#episode`,
    name: story.title,
    description: storyDescription(story),
    url: pageUrl,
    datePublished: story.date,
    dateModified: storyDateModified(story),
    episodeNumber: story.ep,
    image: coverUrl,
    inLanguage: LANGUAGE,
    author: AUTHORS.map((name) => ({ "@type": "Person", name })),
    publisher: { "@id": `${siteUrl}/#organization` },
    ...(timeRequired ? { duration: timeRequired, timeRequired } : {}),
    associatedMedia: transcriptMedia
      ? [
          {
            "@type": "MediaObject",
            contentUrl: audioUrl,
            encodingFormat: "audio/mpeg",
          },
          transcriptMedia,
        ]
      : {
          "@type": "MediaObject",
          contentUrl: audioUrl,
          encodingFormat: "audio/mpeg",
        },
    partOfSeries: {
      "@type": "PodcastSeries",
      "@id": `${siteUrl}/#podcast-series`,
      name: CHANNEL_TITLE,
      url: siteUrl,
    },
  };
}

export function faqPageJsonLd(faqs: FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export type BreadcrumbItem = {
  name: string;
  url: string;
};

/** 麵包屑結構化資料；url 一律轉為以 getSiteUrl() 起頭的絕對網址 */
export function breadcrumbListJsonLd(
  items: BreadcrumbItem[],
): Record<string, unknown> {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith(siteUrl) ? item.url : absoluteUrl(item.url),
    })),
  };
}

/**
 * `"3–7 歲"` → `"3-7"`。schema.org `typicalAgeRange` 只吃 ASCII 連字號，
 * 且不接受單位；資料檔用的是全形連接號（en dash），這裡一併正規化。
 */
export function typicalAgeRange(ageRange: string): string {
  return ageRange
    .replace(/\s*歲\s*$/u, "")
    .replace(/[\u2010-\u2015\u2212]/gu, "-")
    .replace(/\s+/gu, "");
}

function gameId(game: GameMeta): string {
  return `${getSiteUrl()}${game.href}#game`;
}

/**
 * 單一小遊戲的 VideoGame 結構化資料。
 *
 * 用 `VideoGame` 而不是 `SoftwareApplication`：這幾頁是可直接遊玩的網頁遊戲，
 * 不是可安裝的應用；`gamePlatform: "Web browser"` 讓爬蟲知道不需下載。
 */
export function videoGameJsonLd(game: GameMeta): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const modified = STATIC_PAGE_MODIFIED_DATES[game.href];

  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    "@id": gameId(game),
    name: game.title,
    description: game.desc,
    url: `${siteUrl}${game.href}`,
    image: absoluteUrl(game.art.cover),
    inLanguage: LANGUAGE,
    genre: "Casual",
    gamePlatform: "Web browser",
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    playMode: "SinglePlayer",
    typicalAgeRange: typicalAgeRange(game.ageRange),
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "TWD",
      availability: "https://schema.org/InStock",
    },
    publisher: { "@id": `${siteUrl}/#organization` },
    ...(modified ? { dateModified: modified } : {}),
  };
}

/** 遊戲 hub 的 ItemList：讓爬蟲一次看到每款遊戲與其排序（hub 傳入站序排好的清單）。 */
export function gameListJsonLd(
  games: readonly GameMeta[] = GAMES,
): Record<string, unknown> {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}/games#games`,
    name: "車車遊樂園小遊戲",
    description:
      "車車遊樂園的親子小遊戲清單：繪本塗塗鴉、車車消消樂與多多壽司屋。",
    url: `${siteUrl}/games`,
    numberOfItems: games.length,
    itemListElement: games.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: videoGameJsonLd(game),
    })),
  };
}

export function characterCreativeWorkJsonLd(
  characters: Character[],
): Record<string, unknown> {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${siteUrl}/characters#creative-work`,
    name: "車車遊樂園原創角色",
    description:
      "車車遊樂園的原創車車角色名冊，整理角色個性、車種與出場故事。",
    url: `${siteUrl}/characters`,
    dateModified: STATIC_PAGE_MODIFIED_DATES["/characters"],
    inLanguage: LANGUAGE,
    isPartOf: {
      "@type": "PodcastSeries",
      "@id": `${siteUrl}/#podcast-series`,
      name: CHANNEL_TITLE,
    },
    character: characters.map((character) => ({
      "@type": "Person",
      "@id": `${siteUrl}/characters#${character.id}`,
      name: character.name,
      description: `${character.vehicle}角色，${character.personality}`,
      url: `${siteUrl}/characters#${character.id}`,
      ...(character.ref ? { image: absoluteUrl(`/${character.ref}`) } : {}),
    })),
  };
}

export function playgroundPlaceJsonLd(
  place: Playground,
): Record<string, unknown> {
  const url = playgroundDetailUrl(place.id);

  return {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": `${url}#place`,
    name: place.name,
    url,
    description: playgroundDetailDescription(place),
    address: {
      "@type": "PostalAddress",
      addressCountry: "TW",
      addressLocality: place.city,
      ...(place.district ? { addressRegion: place.district } : {}),
      streetAddress: place.address,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.lat,
      longitude: place.lng,
    },
    isAccessibleForFree: place.free,
    ...(place.officialUrl ? { sameAs: place.officialUrl } : {}),
  };
}

export function playgroundCollectionJsonLd(
  resolved: ResolvedCollection,
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}${collectionPath(resolved.definition.slug)}`;
  const collectionId = `${pageUrl}#collection`;
  const itemListId = `${pageUrl}#item-list`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": collectionId,
        name: resolved.definition.title,
        url: pageUrl,
        description: collectionDescription(resolved),
        inLanguage: LANGUAGE,
        mainEntity: { "@id": itemListId },
      },
      {
        "@type": "ItemList",
        "@id": itemListId,
        name: resolved.definition.title,
        url: pageUrl,
        numberOfItems: resolved.activeCount,
        itemListOrder: "https://schema.org/ItemListUnordered",
        itemListElement: resolved.places.map((place, index) => {
          const detailUrl = playgroundDetailUrl(place.id);
          return {
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Place",
              "@id": `${detailUrl}#place`,
              name: place.name,
              url: detailUrl,
            },
          };
        }),
      },
    ],
  };
}

/**
 * 親子遊樂地圖的地點清單（ItemList of Place）。
 * 卡片列表本身受篩選影響，這裡固定輸出全部收錄地點，讓各縣市名稱有穩定的結構化訊號。
 */
export function playgroundItemListJsonLd(places: readonly Playground[]) {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/for-parents/play-map`;

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${pageUrl}#item-list`,
    name: "親子遊樂地圖收錄地點",
    description:
      "適合 3–8 歲親子的公園、博物館、動物園與農場清單，含縣市、是否室內與是否免費。",
    url: pageUrl,
    dateModified: STATIC_PAGE_MODIFIED_DATES["/for-parents/play-map"],
    inLanguage: LANGUAGE,
    numberOfItems: places.length,
    itemListOrder: "https://schema.org/ItemListUnordered",
    itemListElement: places.map((place, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Place",
        "@id": `${playgroundDetailUrl(place.id)}#place`,
        name: place.name,
        url: playgroundDetailUrl(place.id),
        address: {
          "@type": "PostalAddress",
          addressCountry: "TW",
          addressLocality: place.city,
          ...(place.district ? { addressRegion: place.district } : {}),
          streetAddress: place.address,
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: place.lat,
          longitude: place.lng,
        },
        isAccessibleForFree: place.free,
        ...(place.officialUrl ? { sameAs: place.officialUrl } : {}),
      },
    })),
  };
}
