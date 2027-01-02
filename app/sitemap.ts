import type { MetadataRoute } from "next";
import { allVehicles, getStories, publicTopicTags } from "@/data/content";
import { storyDateModified } from "@/data/story-dates";
import { listPlaygrounds } from "@/data/playgrounds";
import { englishStoryEntry } from "@/data/en/catalog";
import { visibleEnglishSlugs } from "@/data/en/output";
import { universe } from "@/data/universe";
import {
  assertCollectionDefinitions,
  collectionPath,
  listCollectionDefinitions,
} from "@/lib/play-map/playground-collections";
import { englishSitemapPaths } from "@/lib/i18n/seo";
import {
  collectionModifiedDate,
  STATIC_PAGE_MODIFIED_DATES,
} from "@/lib/page-freshness";
import { playgroundDetailPath } from "@/lib/play-map/playground-detail";
import {
  listParentArticles,
  parentArticlePath,
} from "@/lib/parents/parent-articles";
import {
  listTravelAbroadArticles,
  travelAbroadArticlePath,
  travelAbroadIndexPath,
} from "@/lib/parents/parent-travel-abroad";
import { listNewsletters, newsletterPath } from "@/lib/subscribe/newsletters";
import { pictureBookStories } from "@/lib/story/picture-books";
import { getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  assertCollectionDefinitions();
  const baseUrl = getSiteUrl();
  const stories = getStories();
  const collectionModified = collectionModifiedDate(stories);

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: collectionModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/stories`,
      lastModified: collectionModified,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/picture-books`,
      lastModified: collectionModifiedDate(pictureBookStories()),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/topic`,
      lastModified: collectionModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/for-parents/play-map`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/for-parents/play-map"],
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/for-parents/articles`,
      lastModified:
        listParentArticles()[listParentArticles().length - 1]?.publishedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/newsletter`,
      lastModified: listNewsletters()[listNewsletters().length - 1]?.publishedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/subscribe`,
      lastModified: collectionModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/feedback`,
      lastModified: collectionModified,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/characters`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/characters"],
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/about"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/adventures`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/adventures"],
      changeFrequency: "monthly",
      priority: 0.65,
    },
    // 僅開放島進 sitemap（與 generateMetadata robots.index 對齊；status 改 open 即自動跟上）。
    ...universe.zones
      .filter((z) => z.status === "open")
      .map((z) => ({
        url: `${baseUrl}/adventures/${z.id}`,
        lastModified: STATIC_PAGE_MODIFIED_DATES["/adventures"],
        changeFrequency: "monthly" as const,
        priority: 0.65,
      })),
    {
      url: `${baseUrl}/games`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/games"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/games/candy-match`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/games/candy-match"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/games/dino-sushi`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/games/dino-sushi"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/games/coloring-book`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/games/coloring-book"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/games/orange-express`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/games/orange-express"],
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/legal`,
      lastModified: STATIC_PAGE_MODIFIED_DATES["/legal"],
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const parentArticlePages: MetadataRoute.Sitemap = listParentArticles().map(
    (article) => ({
      url: `${baseUrl}${parentArticlePath(article.slug)}`,
      lastModified: article.publishedAt,
      changeFrequency: "yearly" as const,
      priority: 0.65,
    }),
  );

  const travelArticles = listTravelAbroadArticles();
  const travelAbroadPages: MetadataRoute.Sitemap =
    travelArticles.length === 0
      ? []
      : [
          {
            url: `${baseUrl}${travelAbroadIndexPath()}`,
            lastModified: travelArticles[travelArticles.length - 1]?.publishedAt,
            changeFrequency: "monthly" as const,
            priority: 0.7,
          },
          ...travelArticles.map((article) => ({
            url: `${baseUrl}${travelAbroadArticlePath(article.slug)}`,
            lastModified: article.publishedAt,
            changeFrequency: "yearly" as const,
            priority: 0.65,
          })),
        ];

  const newsletterPages: MetadataRoute.Sitemap = listNewsletters().map(
    (issue) => ({
      url: `${baseUrl}${newsletterPath(issue.slug)}`,
      lastModified: issue.publishedAt,
      changeFrequency: "yearly" as const,
      priority: 0.65,
    }),
  );

  const storyPages: MetadataRoute.Sitemap = stories.map((story) => ({
    url: `${baseUrl}/story/${story.slug}`,
    lastModified: storyDateModified(story),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const topicPages: MetadataRoute.Sitemap = publicTopicTags().map((tag) => ({
    url: `${baseUrl}/topic/${encodeURIComponent(tag)}`,
    lastModified: collectionModified,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const vehiclePages: MetadataRoute.Sitemap = allVehicles().map((vehicle) => ({
    url: `${baseUrl}/vehicles/${encodeURIComponent(vehicle)}`,
    lastModified: collectionModified,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const playgroundPages: MetadataRoute.Sitemap = listPlaygrounds().map(
    (place) => ({
      url: `${baseUrl}${playgroundDetailPath(place.id)}`,
    }),
  );

  const collectionPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/for-parents/play-map/collections` },
    ...listCollectionDefinitions().map((definition) => ({
      url: `${baseUrl}${collectionPath(definition.slug)}`,
    })),
  ];

  const englishSlugs = visibleEnglishSlugs();
  const englishPages: MetadataRoute.Sitemap = englishSitemapPaths({
    visible: englishSlugs !== undefined,
    slugs: englishSlugs ?? [],
  }).map((path) => {
    const slug = /^\/en\/story\/(.+)$/.exec(path)?.[1];
    return {
      url: `${baseUrl}${path}`,
      // 單集用英文自己的審定日；中文改稿不代表英文頁有更新。
      lastModified: slug ? englishStoryEntry(slug)?.reviewedOn : STATIC_PAGE_MODIFIED_DATES[path],
      changeFrequency: "monthly",
      priority: slug ? 0.6 : 0.7,
    };
  });

  return [
    ...staticPages,
    ...parentArticlePages,
    ...travelAbroadPages,
    ...newsletterPages,
    ...collectionPages,
    ...playgroundPages,
    ...storyPages,
    ...topicPages,
    ...vehiclePages,
    ...englishPages,
  ];
}
