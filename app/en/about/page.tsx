import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AboutParentFaq from "@/components/about/AboutParentFaq";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import Icon from "@/components/ui/Icon";
import { englishStories } from "@/data/en/catalog";
import { englishBreadcrumbJsonLd } from "@/data/en/json-ld";
import { pairedAlternates } from "@/data/en/output";
import { EN_ABOUT, EN_SITE_NAME, englishParentFaq } from "@/data/en/site";
import { representativeParentStories } from "@/lib/parents/for-parents";
import { enI18n } from "@/lib/i18n/en-i18n";
import { fill } from "@/lib/i18n/locale";
import { faqPageJsonLd } from "@/lib/geo/json-ld";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import styles from "../../about/page.module.css";

export const metadata: Metadata = {
  title: EN_ABOUT.title,
  description: EN_ABOUT.description,
  alternates: pairedAlternates("/en/about", "/about"),
  ...pageSocialMetadata({
    title: `${EN_ABOUT.title} · ${EN_SITE_NAME}`,
    description: EN_ABOUT.description,
    url: "/en/about",
    type: "website",
    locale: "en",
  }),
};

const HOSTS = [
  { name: "Mami", src: "/characters/馬米.jpg", className: styles.hostMami },
  { name: "Bonbon", src: "/characters/Bonbon.jpg", className: styles.hostBonbon },
] as const;

export default function EnglishAboutPage() {
  const stories = englishStories();
  const faq = englishParentFaq(stories.length);

  return (
    <main className={styles.main}>
      <JsonLd data={faqPageJsonLd(faq.questions.map(({ question, answer }) => ({ question, answer })))} />
      <JsonLd data={englishBreadcrumbJsonLd([{ name: EN_ABOUT.title, path: "/en/about" }])} />
      <Link href="/en/stories" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />
        {EN_ABOUT.back}
      </Link>

      <h1 className={styles.title}>{EN_ABOUT.heading}</h1>

      <figure className={styles.hosts}>
        {HOSTS.map((host) => (
          <span key={host.name} className={`${styles.hostAvatar} ${host.className}`}>
            <Image
              data-protected="image"
              draggable={false}
              src={host.src}
              alt={fill(enI18n.dict.characters.portraitAlt, { name: host.name })}
              fill
              sizes="112px"
              className={styles.hostImg}
            />
          </span>
        ))}
        <figcaption className={styles.hostsCaption}>{EN_ABOUT.photoCaption}</figcaption>
      </figure>

      <section className={styles.lede} aria-label={EN_ABOUT.letterLabel}>
        {EN_ABOUT.letter.map((paragraph) => (
          <p key={paragraph} className={styles.text}>
            {paragraph}
          </p>
        ))}
        <p className={styles.tagline}>
          {EN_ABOUT.tagline[0]}
          <br />
          {EN_ABOUT.tagline[1]}
        </p>
      </section>

      <AboutParentFaq
        content={faq}
        stories={representativeParentStories(stories)}
        i18n={enI18n}
      />

      <SiteFooter i18n={enI18n} />
    </main>
  );
}
