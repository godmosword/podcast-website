import type { Metadata } from "next";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allVehicles, getStoriesByVehicle } from "@/data/content";
import { breadcrumbListJsonLd, faqPageJsonLd } from "@/lib/geo/json-ld";
import { collectionModifiedDate } from "@/lib/page-freshness";
import { GeoSrOnlyLede } from "@/lib/geo/geo-sr-only-lede";
import { vehicleDefinitionSummary, vehicleFaqs } from "@/lib/geo/vehicle-geo";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import StoryCard from "@/components/story/StoryCard";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

export function generateStaticParams() {
  return allVehicles().map((vehicle) => ({ vehicle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ vehicle: string }>;
}): Promise<Metadata> {
  const { vehicle } = await params;
  const name = decodeURIComponent(vehicle);
  const stories = getStoriesByVehicle(name);
  if (stories.length === 0) {
    return { title: "找不到車種" };
  }

  const description = vehicleDefinitionSummary(name, stories);
  return {
    title: `${name}故事`,
    description,
    alternates: { canonical: `/vehicles/${encodeURIComponent(name)}` },
    other: { dateModified: collectionModifiedDate(stories) },
    ...pageSocialMetadata({
      title: `${name}故事 · 車車遊樂園`,
      description,
      url: `/vehicles/${encodeURIComponent(name)}`,
      type: "website",
    }),
  };
}

export default async function VehiclePage({
  params,
}: {
  params: Promise<{ vehicle: string }>;
}) {
  const { vehicle: encoded } = await params;
  const vehicle = decodeURIComponent(encoded);
  const stories = getStoriesByVehicle(vehicle);

  if (stories.length === 0) {
    notFound();
  }

  const lede = vehicleDefinitionSummary(vehicle, stories);
  const faqs = vehicleFaqs(vehicle, stories);

  return (
    <main className={styles.main}>
      <JsonLd data={faqPageJsonLd(faqs)} />
      <JsonLd
        data={breadcrumbListJsonLd([
          { name: "車車遊樂園", url: "/" },
          { name: "全部故事", url: "/stories" },
          { name: `${vehicle}故事屋`, url: `/vehicles/${encodeURIComponent(vehicle)}` },
        ])}
      />
      <Link href="/" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
      </Link>

      <h1 className={styles.title}>{vehicle}故事屋</h1>
      <GeoSrOnlyLede>{lede}</GeoSrOnlyLede>
      <p className={styles.subtitle}>{stories.length} 則故事等你來聽</p>

      <ul className={styles.list}>
        {stories.map((story) => (
          <li key={story.slug}>
            <StoryCard story={story} hideMeta />
          </li>
        ))}
      </ul>

      <p className={styles.more}>
        <Link href="/about#parent-faq-heading">給家長的常見問題</Link>
      </p>

      <SiteFooter />
    </main>
  );
}
