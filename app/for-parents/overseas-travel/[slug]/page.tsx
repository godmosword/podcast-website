import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/site/SiteFooter";
import { ParentArticleView } from "@/components/for-parents/ParentArticleView";
import styles from "@/components/for-parents/ParentSectionPage.module.css";
import JsonLd from "@/components/site/JsonLd";
import { blogPostingJsonLd, breadcrumbListJsonLd } from "@/lib/geo/json-ld";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import { parentSection } from "@/lib/parents/parent-sections";
import {
  getTravelAbroadArticle,
  listTravelAbroadArticles,
  travelAbroadArticlePath,
  travelAbroadIndexPath,
  travelAbroadNeighbors,
} from "@/lib/parents/parent-travel-abroad";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return listTravelAbroadArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getTravelAbroadArticle(slug);
  if (!article) return { title: "找不到文章" };
  const description = article.excerpt.replaceAll("\n", "");
  const path = travelAbroadArticlePath(article.slug);
  return {
    title: article.title,
    description,
    alternates: { canonical: path },
    ...pageSocialMetadata({
      title: `${article.title} · 車車遊樂園`,
      description,
      url: path,
      type: "article",
      publishedTime: article.publishedAt,
      image: article.coverImage,
      imageAlt: article.coverAlt ?? article.title,
    }),
  };
}

export default async function ParentTravelAbroadArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = getTravelAbroadArticle(slug);
  if (!article) notFound();
  const { previous, next } = travelAbroadNeighbors(article.slug);
  const section = parentSection("parent-travel-abroad");

  return (
    <main className={styles.main}>
      <JsonLd
        data={blogPostingJsonLd({
          headline: article.title,
          description: article.excerpt.replaceAll("\n", ""),
          path: travelAbroadArticlePath(article.slug),
          datePublished: article.publishedAt,
          image: article.coverImage,
        })}
      />
      <JsonLd
        data={breadcrumbListJsonLd([
          { name: "車車遊樂園", url: "/" },
          { name: section.label, url: travelAbroadIndexPath() },
          { name: article.title, url: travelAbroadArticlePath(article.slug) },
        ])}
      />
      <ParentArticleView
        article={article}
        previous={previous}
        next={next}
        indexHref={travelAbroadIndexPath()}
        indexLabel="回到國外旅遊"
        hrefFor={travelAbroadArticlePath}
      />
      <SiteFooter />
    </main>
  );
}
