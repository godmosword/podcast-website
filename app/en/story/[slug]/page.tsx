import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CharacterCastBar from "@/components/characters/CharacterCastBar";
import FavoriteButton from "@/components/story/FavoriteButton";
import JsonLd from "@/components/site/JsonLd";
import PlayButton from "@/components/story/PlayButton";
import RelatedStories from "@/components/story/RelatedStories";
import ShareButton from "@/components/story/ShareButton";
import SiteFooter from "@/components/site/SiteFooter";
import CoverOnlyTag from "@/components/story/CoverOnlyTag";
import OpenDetailsOnHash from "@/components/story/OpenDetailsOnHash";
import StoryCoListen, { STORY_CO_LISTEN_ID } from "@/components/story/StoryCoListen";
import StoryCoverMorph from "@/components/story/StoryCoverMorph";
import StoryBackLink from "@/components/story/StoryBackLink";
import StoryImage from "@/components/story/StoryImage";
import StoryMeta from "@/components/story/StoryMeta";
import Icon from "@/components/ui/Icon";
import { getStory } from "@/data/content";
import {
  englishNextStory,
  englishRelatedStories,
  englishStories,
  englishStory,
  englishStoryEntry,
} from "@/data/en/catalog";
import { englishCharactersForStory } from "@/data/en/characters";
import { englishBreadcrumbJsonLd, englishEpisodePageJsonLd } from "@/data/en/json-ld";
import { pairedAlternates } from "@/data/en/output";
import { EN_STORIES, EN_STORY } from "@/data/en/site";
import { enI18n } from "@/lib/i18n/en-i18n";
import { fill } from "@/lib/i18n/locale";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import { lineShareUrl, storyLineShareText, storyShareUrl } from "@/lib/story/share-story";
import { isCoverOnlyStory } from "@/lib/story/story-format";
import { storyAudioUrl, storyCoverPath } from "@/lib/story/story-utils";
import { hasFullTranscript } from "@/lib/story/transcript";
import styles from "../../../story/[slug]/page.module.css";

type StoryPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return englishStories().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = englishStoryEntry(slug);
  if (!englishStory(slug) || !entry) return { title: EN_STORY.notFoundTitle };
  const { title } = entry;
  const path = `/en/story/${slug}`;
  const description = fill(EN_STORY.metaDescription, { blurb: entry.blurb });
  return {
    title,
    description,
    alternates: pairedAlternates(path, `/story/${slug}`),
    ...pageSocialMetadata({
      title,
      description,
      url: path,
      type: "website",
      locale: "en",
      // 動態分享圖會畫中文標題，英文版直接用封面。
      image: storyCoverPath(slug),
      imageAlt: fill(enI18n.dict.story.coverAlt, { title }),
    }),
  };
}

export default async function EnglishStoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const story = englishStory(slug);
  const entry = englishStoryEntry(slug);
  const zhStory = getStory(slug);
  if (!story || !entry || !zhStory) notFound();

  const nextStory = englishNextStory(slug);
  const related = englishRelatedStories(slug, 3, nextStory ? [nextStory.slug] : []);
  const characters = englishCharactersForStory(slug);
  const isOutline = entry.scenes.kind === "outline";

  return (
    <main className={styles.main} data-deferred-brand-font="story-detail">
      <JsonLd
        data={englishEpisodePageJsonLd(
          zhStory,
          entry,
          fill(EN_STORY.metaDescription, { blurb: entry.blurb }),
        )}
      />
      <JsonLd
        data={englishBreadcrumbJsonLd([
          { name: EN_STORIES.title, path: "/en/stories" },
          { name: entry.title, path: `/en/story/${slug}` },
        ])}
      />
      <StoryBackLink fallbackHref="/en/stories" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />
        {EN_STORY.back}
      </StoryBackLink>

      <article className={styles.article}>
        <div className={styles.hero}>
          <h1 className={styles.title}>{story.title}</h1>
          {entry.subtitle ? (
            <p data-protected="text" className={styles.subtitle}>
              {entry.subtitle}
            </p>
          ) : null}

          <div className={styles.coverWrap}>
            <StoryCoverMorph slug={slug}>
              <StoryImage
                large
                src={storyCoverPath(slug)}
                alt={fill(enI18n.dict.story.coverAlt, { title: story.title })}
                fill
                className={styles.cover}
                priority
              />
            </StoryCoverMorph>
          </div>

          <StoryMeta story={story} showTags={false} className={styles.heroMeta} i18n={enI18n} />
        </div>

        <div className={styles.actions}>
          <PlayButton
            href={`/en/story/${slug}/play`}
            slug={slug}
            audioSrc={storyAudioUrl(slug, story.audio)}
            className={styles.playMain}
            label={fill(EN_STORY.playLabel, { title: story.title })}
            i18n={enI18n}
          />
          {isCoverOnlyStory(story) ? (
            <p className={styles.coverOnlyNote}>
              <CoverOnlyTag i18n={enI18n} />
              {EN_STORY.coverOnlyNote}
            </p>
          ) : null}
          <ShareButton
            storySlug={slug}
            shareUrl={storyShareUrl(slug, "en")}
            lineUrl={lineShareUrl(storyLineShareText(story, enI18n))}
            leading={<FavoriteButton slug={slug} />}
            className={styles.shareRow}
            appearance="quiet"
          />
        </div>

        <section className={styles.introSection} aria-labelledby="story-intro-heading">
          <h2 id="story-intro-heading" className={styles.sectionHeading}>
            {EN_STORY.about}
          </h2>
          <p data-protected="text" className={styles.definition}>
            {entry.about}
          </p>
        </section>

        <details className={`${styles.contentSection} ${styles.outline}`}>
          <summary className={styles.outlineSummary}>
            <Icon
              name="chevron-right"
              size={18}
              className={`icon-lead icon-disclosure ${styles.outlineIcon}`}
            />
            {isOutline ? EN_STORY.outline : EN_STORY.keyScenes}
          </summary>
          {isOutline ? null : <p className={styles.outlineNote}>{EN_STORY.keyScenesNote}</p>}
          <ol data-protected="text" className={styles.lines}>
            {entry.scenes.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          {isOutline && hasFullTranscript(zhStory) ? (
            <a
              href={`/story/${slug}/transcript.vtt`}
              hrefLang="zh-Hant"
              className={styles.inlineLink}
            >
              {EN_STORY.transcript}
            </a>
          ) : null}
        </details>

        {characters.length > 0 ? (
          <section className={styles.contentSection} aria-labelledby="characters-heading">
            <h2 id="characters-heading" className={styles.sectionHeading}>
              {EN_STORY.characters}
            </h2>
            <CharacterCastBar characters={characters} i18n={enI18n} />
          </section>
        ) : null}

        <StoryCoListen
          story={story}
          questions={entry.questions}
          className={`${styles.contentSection} ${styles.outline} ${styles.coListen}`}
          summaryClassName={styles.outlineSummary}
          iconClassName={styles.outlineIcon}
          i18n={enI18n}
        />
        <OpenDetailsOnHash id={STORY_CO_LISTEN_ID} />

        <RelatedStories stories={related} nextStory={nextStory} i18n={enI18n} />
      </article>

      <SiteFooter compact campaign={slug} i18n={enI18n} />
    </main>
  );
}
