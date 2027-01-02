import type { Metadata } from "next";
import CharacterCatalogGrid from "@/components/characters/CharacterCatalogGrid";
import CharacterCatalogMeta from "@/components/characters/CharacterCatalogMeta";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import { englishEpisodesFor } from "@/data/en/catalog";
import { englishCharacters } from "@/data/en/characters";
import {
  ENGLISH_CHARACTER_FAQS,
  englishBreadcrumbJsonLd,
  englishCharactersJsonLd,
} from "@/data/en/json-ld";
import { pairedAlternates } from "@/data/en/output";
import { EN_CHARACTERS, EN_SITE_NAME } from "@/data/en/site";
import { sortCatalogCharacters } from "@/lib/characters/character-catalog";
import { enI18n } from "@/lib/i18n/en-i18n";
import { faqPageJsonLd } from "@/lib/geo/json-ld";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import styles from "../../characters/page.module.css";

export const metadata: Metadata = {
  title: EN_CHARACTERS.title,
  description: EN_CHARACTERS.description,
  alternates: pairedAlternates("/en/characters", "/characters"),
  ...pageSocialMetadata({
    title: `${EN_CHARACTERS.title} · ${EN_SITE_NAME}`,
    description: EN_CHARACTERS.description,
    url: "/en/characters",
    type: "website",
    locale: "en",
  }),
};

export default function EnglishCharactersPage() {
  const characters = sortCatalogCharacters(englishCharacters());
  const episodesById = Object.fromEntries(
    characters.map(({ id, appearsIn }) => [id, englishEpisodesFor(appearsIn)]),
  );

  return (
    <main className={styles.main}>
      <JsonLd data={englishCharactersJsonLd(characters)} />
      <JsonLd data={faqPageJsonLd(ENGLISH_CHARACTER_FAQS)} />
      <JsonLd
        data={englishBreadcrumbJsonLd([{ name: EN_CHARACTERS.title, path: "/en/characters" }])}
      />

      <header className={styles.header}>
        <h1 id="characters-title" className={styles.title}>
          {EN_CHARACTERS.title}
        </h1>
        <p className={styles.eyebrow}>
          {EN_CHARACTERS.intro[0]}
          <br />
          {EN_CHARACTERS.intro[1]}
        </p>
        <CharacterCatalogMeta characters={characters} className={styles.meta} />
      </header>

      <CharacterCatalogGrid characters={characters} episodesById={episodesById} />

      <SiteFooter compact showPlatformSubscribe={false} i18n={enI18n} />
    </main>
  );
}
