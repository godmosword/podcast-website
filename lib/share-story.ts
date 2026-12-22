import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill, localePath, type Locale } from "@/lib/i18n/locale";
import { getSiteUrl } from "@/lib/site-url";

export function storyShareUrl(slug: string, locale: Locale = "zh"): string {
  return `${getSiteUrl()}${localePath(locale, `/story/${slug}`)}`;
}

/** LINE 分享文案模板（標題 + 大綱或預設句 + 官網連結）。 */
export function storyLineShareText(
  params: {
    ep: number;
    title: string;
    slug: string;
    summary?: string;
  },
  { locale, dict }: I18n = zhI18n,
): string {
  const url = storyShareUrl(params.slug, locale);
  const headline = fill(dict.share.headline, { ep: params.ep, title: params.title });
  const teaser = params.summary?.trim() || dict.share.fallback;
  return `${headline}\n${teaser}\n${url}`;
}

export function lineShareUrl(text: string): string {
  return `https://line.me/R/msg/text/?${encodeURIComponent(text)}`;
}
