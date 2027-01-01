import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import { ParentArticleList } from "@/components/for-parents/ParentArticleList";
import { ParentArticlesMasthead } from "@/components/for-parents/ParentArticlesMasthead";
import { NewsletterSubscribeForm } from "@/components/newsletter/NewsletterSubscribeForm";
import JsonLd from "@/components/site/JsonLd";
import { breadcrumbListJsonLd } from "@/lib/geo/json-ld";
import { isNewsletterSubscribeOpen } from "@/lib/subscribe/newsletter-subscribe";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import {
  listNewsletters,
  newsletterPath,
  newsletterReadingMinutes,
  newslettersLayout,
} from "@/lib/subscribe/newsletters";
import { parentSection } from "@/lib/parents/parent-sections";
import styles from "@/app/for-parents/articles/page.module.css";

const section = parentSection("newsletter");

export const metadata: Metadata = {
  title: section.label,
  description: section.description,
  alternates: { canonical: section.href },
  ...pageSocialMetadata({
    title: `${section.label} · 車車遊樂園`,
    description: section.description,
    url: section.href,
    type: "website",
  }),
};

export default function NewsletterIndexPage() {
  const issues = listNewsletters();
  const layout = newslettersLayout(issues);
  const longestMinutes = Math.max(1, ...issues.map(newsletterReadingMinutes));

  return (
    <main className={styles.main}>
      <JsonLd
        data={breadcrumbListJsonLd([
          { name: "車車遊樂園", url: "/" },
          { name: section.label, url: section.href },
        ])}
      />
      <ParentArticlesMasthead
        title={section.label}
        count={issues.length}
        latestPublishedAt={layout.latest?.publishedAt ?? null}
        longestMinutes={longestMinutes}
        variant="newsletter"
      />
      {/* 這頁是靜態產生，收件狀態在 build 時算定。Vercel 改環境變數一定要重新部署（會重新 build），
          所以頁面與送出端讀到的是同一份設定；同 /subscribe 的 registrationOpen。 */}
      <NewsletterSubscribeForm open={isNewsletterSubscribeOpen()} />
      <ParentArticleList layout={layout} hrefFor={newsletterPath} variant="newsletter" />
      <SiteFooter compact showPlatformSubscribe={false} />
    </main>
  );
}
