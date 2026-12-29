import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/locale";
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
  /** 英文頁傳 `en`；中文頁不必傳。 */
  locale?: Locale;
};

const OG_LOCALE = { zh: "zh_TW", en: "en_US" } as const;

/** 預設分享圖上沒有文字，中英共用同一張，只換替代文字。 */
const DEFAULT_IMAGE_ALT = { zh: DEFAULT_OG_IMAGE_ALT, en: "Car Car Playground home page" } as const;

/** 子頁 openGraph 會覆蓋 layout 預設，故每頁一併明確提供 OG 與 Twitter 欄位。 */
export function pageSocialMetadata({
  title,
  description,
  url,
  type,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  publishedTime,
  locale = "zh",
}: PageSocialMetadataInput): Pick<Metadata, "openGraph" | "twitter"> {
  const alt =
    imageAlt ?? (image === DEFAULT_OG_IMAGE ? DEFAULT_IMAGE_ALT[locale] : title);
  const images =
    image === DEFAULT_OG_IMAGE
      ? [{ ...defaultOgImage(), alt }]
      : [{ url: image, alt }];
  const openGraph =
    type === "article"
      ? { title, description, url, type, locale: OG_LOCALE[locale], publishedTime, images }
      : { title, description, url, type, locale: OG_LOCALE[locale], images };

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
