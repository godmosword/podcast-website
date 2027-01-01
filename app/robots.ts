import type { MetadataRoute } from "next";
import {
  AI_RETRIEVAL_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  ROBOTS_PRIVATE_PATHS,
} from "@/lib/geo/robots-policy";
import { getSiteUrl } from "@/lib/site-url";

// 後台路徑說明見 ROBOTS_PRIVATE_PATHS。
const PRIVATE_PATHS = [...ROBOTS_PRIVATE_PATHS];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      ...AI_RETRIEVAL_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
      ...AI_TRAINING_CRAWLERS.map((userAgent) => ({
        userAgent,
        disallow: "/",
      })),
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
