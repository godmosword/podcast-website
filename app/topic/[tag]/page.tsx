import type { Metadata } from "next";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isRetiredTopicTag, publicTopicTags, getStoriesByTag } from "@/data/content";
import { breadcrumbListJsonLd, faqPageJsonLd } from "@/lib/geo/json-ld";
import { collectionModifiedDate } from "@/lib/page-freshness";
import { GeoSrOnlyLede } from "@/lib/geo/geo-sr-only-lede";
import { topicDefinitionSummary, topicFaqs } from "@/lib/geo/topic-geo";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import StoryCard from "@/components/story/StoryCard";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

export function generateStaticParams() {
  return publicTopicTags().map((tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag: encoded } = await params;
  const tag = decodeURIComponent(encoded);
  const stories = getStoriesByTag(tag);
  if (isRetiredTopicTag(tag) || stories.length === 0) {
    return { title: "找不到主題" };
  }

  const description = topicDefinitionSummary(tag, stories);
  return {
    title: `${tag}主題故事`,
    description,
    alternates: { canonical: `/topic/${encodeURIComponent(tag)}` },
    other: { dateModified: collectionModifiedDate(stories) },
    ...pageSocialMetadata({
      title: `${tag}主題故事 · 車車遊樂園`,
      description,
      url: `/topic/${encodeURIComponent(tag)}`,
      type: "website",
    }),
  };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag: encoded } = await params;
  const tag = decodeURIComponent(encoded);
  const stories = getStoriesByTag(tag);

  if (isRetiredTopicTag(tag) || stories.length === 0) {
    notFound();
  }

  const lede = topicDefinitionSummary(tag, stories);
  const faqs = topicFaqs(tag, stories);

  return (
    <main className={styles.main}>
      <JsonLd data={faqPageJsonLd(faqs)} />
      <JsonLd
        data={breadcrumbListJsonLd([
          { name: "車車遊樂園", url: "/" },
          { name: "主題標籤", url: "/topic" },
          { name: `${tag}主題故事`, url: `/topic/${encodeURIComponent(tag)}` },
        ])}
      />
      <Link href="/" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
      </Link>

      <h1 className={styles.title}>{tag}主題故事</h1>
      <GeoSrOnlyLede>{lede}</GeoSrOnlyLede>
      <p className={styles.subtitle}>{stories.length} 則故事等你來聽</p>

      <ul className={styles.list}>
        {stories.map((story, i) => (
          <li key={story.slug}>
            <StoryCard story={story} index={i} hideMeta />
          </li>
        ))}
      </ul>

      <p className={styles.more}>
        <Link href="/topic">瀏覽其他主題<Icon name="arrow-right" size={16} className="icon-trail" /></Link>
        {" · "}
        <Link href="/about#parent-faq-heading">給家長的常見問題</Link>
      </p>

      <SiteFooter />
    </main>
  );
}
