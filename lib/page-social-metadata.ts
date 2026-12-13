import type { Metadata } from "next";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  defaultOgImage,
} from "@/lib/site-url";

type PageSocialMetadataInput = {
  title: string;
  description: string;
  url: string;
  type: "website" | "article";
  image?: string;
  imageAlt?: string;
  publishedTime?: string;
};

/** 子頁 openGraph 會覆蓋 layout 預設，故每頁一併明確提供 OG 與 Twitter 欄位。 */
export function pageSocialMetadata({
  title,
  description,
  url,
  type,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  publishedTime,
}: PageSocialMetadataInput): Pick<Metadata, "openGraph" | "twitter"> {
  const alt =
    imageAlt ?? (image === DEFAULT_OG_IMAGE ? DEFAULT_OG_IMAGE_ALT : title);
  const images =
    image === DEFAULT_OG_IMAGE
      ? [{ ...defaultOgImage(), alt }]
      : [{ url: image, alt }];
  const openGraph =
    type === "article"
      ? { title, description, url, type, locale: "zh_TW" as const, publishedTime, images }
      : { title, description, url, type, locale: "zh_TW" as const, images };

  return {
    openGraph,
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}
