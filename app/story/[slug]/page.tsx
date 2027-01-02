import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCharactersForStory } from "@/data/characters";
import { getStory, getRelated, getNextStory, getStories } from "@/data/content";
import { pairedAlternates } from "@/data/en/output";
import { breadcrumbListJsonLd, podcastEpisodeJsonLd } from "@/lib/geo/json-ld";
import { lineShareUrl, storyLineShareText, storyShareUrl } from "@/lib/story/share-story";
import { storyDefinitionSummary } from "@/lib/geo/story-geo";
import { isCoverOnlyStory } from "@/lib/story/story-format";
import { storyDetailMetadata } from "@/lib/story/story-metadata";
import {
  HIGHLIGHT_SCENE_LABEL,
  HIGHLIGHT_SCENE_NOTE,
  SCENE_OUTLINE_LABEL,
  storyDetailOutline,
} from "@/lib/story/story-key-scenes";
import { getSubtitles } from "@/lib/story/subtitles";
import { hasFullTranscript } from "@/lib/story/transcript";
import { storyDisplayTitle, storySubtitle } from "@/lib/story/story-title";
import { StoryTitleText } from "@/components/story/StoryTitleText";
import { storyAudioUrl, storyCoverPath } from "@/lib/story/story-utils";
import FavoriteButton from "@/components/story/FavoriteButton";
import JsonLd from "@/components/site/JsonLd";
import PlayButton from "@/components/story/PlayButton";
import ShareButton from "@/components/story/ShareButton";
import RelatedStories from "@/components/story/RelatedStories";
import OpenDetailsOnHash from "@/components/story/OpenDetailsOnHash";
import StoryCoListen, {
  hasStoryCoListen,
  STORY_CO_LISTEN_ID,
} from "@/components/story/StoryCoListen";
import CharacterCastBar from "@/components/characters/CharacterCastBar";
import ZoneBadge from "@/components/story/ZoneBadge";
import CoverOnlyTag from "@/components/story/CoverOnlyTag";
import SiteFooter from "@/components/site/SiteFooter";
import StoryCoverMorph from "@/components/story/StoryCoverMorph";
import StoryBackLink from "@/components/story/StoryBackLink";
import StoryImage from "@/components/story/StoryImage";
import StoryMeta from "@/components/story/StoryMeta";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

export function generateStaticParams() {
  return getStories().map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = getStory(slug);
  if (!story) {
    return { title: "找不到故事" };
  }
  const metadata = storyDetailMetadata(story);
  const path = `/story/${slug}`;
  return { ...metadata, alternates: { ...metadata.alternates, ...pairedAlternates(path, path) } };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = getStory(slug);

  if (!story) {
    notFound();
  }

  const nextStory = getNextStory(slug);
  // 「接著聽」那一集已經有自己的封面卡，相關故事不再重複它。
  const related = getRelated(slug, 3, nextStory ? [nextStory.slug] : []);
  const definitionSummary = storyDefinitionSummary(story);
  const trimmedCaptions = (story.captions ?? []).filter((line) => line.trim().length > 0);
  const outline = storyDetailOutline({
    captions: trimmedCaptions,
    cues: trimmedCaptions.length > 0 ? null : getSubtitles(story.slug),
  });
  const characters = getCharactersForStory(story.slug);
  const storyHasFullTranscript = hasFullTranscript(story);
  const hasParentCoListen = hasStoryCoListen(story);

  const subtitle = storySubtitle(story);

  return (
    <main className={styles.main} data-deferred-brand-font="story-detail">
      <JsonLd data={podcastEpisodeJsonLd(story)} />
      <JsonLd
        data={breadcrumbListJsonLd([
          { name: "車車遊樂園", url: "/" },
          { name: "全部故事", url: "/stories" },
          { name: story.title, url: `/story/${story.slug}` },
        ])}
      />
      <StoryBackLink fallbackHref="/stories" className={styles.back}>
        <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
      </StoryBackLink>

      <article className={styles.article}>
        <div className={styles.hero}>
          <h1 className={styles.title}>
            <StoryTitleText text={storyDisplayTitle(story)} />
          </h1>
          {subtitle ? <p data-protected="text" className={styles.subtitle}>{subtitle}</p> : null}

          <div className={styles.coverWrap}>
            <StoryCoverMorph slug={story.slug}>
              <StoryImage
                large
                src={storyCoverPath(story.slug)}
                alt={`${storyDisplayTitle(story)} 封面`}
                fill
                className={styles.cover}
                priority
              />
            </StoryCoverMorph>
          </div>

          <StoryMeta story={story} showTags={false} className={styles.heroMeta} />
        </div>

        <div className={styles.actions}>
          <PlayButton
            href={`/story/${story.slug}/play`}
            slug={story.slug}
            audioSrc={storyAudioUrl(story.slug, story.audio)}
            className={styles.playMain}
            label={`開始看故事：${storyDisplayTitle(story)}`}
          />
          {isCoverOnlyStory(story) ? (
            <p className={styles.coverOnlyNote}>
              <CoverOnlyTag />
              播放時畫面不會換頁。
            </p>
          ) : null}
          <ShareButton
            storySlug={story.slug}
            shareUrl={storyShareUrl(story.slug)}
            lineUrl={lineShareUrl(
              storyLineShareText({
                ep: story.ep,
                title: story.title,
                slug: story.slug,
                summary: story.summary,
              }),
            )}
            leading={<FavoriteButton slug={story.slug} />}
            className={styles.shareRow}
            appearance="quiet"
          />
        </div>

        <section
          className={styles.introSection}
          aria-labelledby="story-intro-heading"
        >
          <h2 id="story-intro-heading" className={styles.sectionHeading}>
            本集介紹
          </h2>
          <p data-protected="text" className={styles.definition}>{definitionSummary}</p>
        </section>

        {outline.kind === "captions" ? (
          <details className={`${styles.contentSection} ${styles.outline}`}>
            <summary className={styles.outlineSummary}>
              <Icon name="chevron-right" size={18} className={`icon-lead icon-disclosure ${styles.outlineIcon}`} />
              {SCENE_OUTLINE_LABEL}
            </summary>
            <ol data-protected="text" className={styles.lines}>
              {outline.lines.map((line, i) => (
                <li key={`${story.slug}-caption-${i}`}>{line}</li>
              ))}
            </ol>
            {storyHasFullTranscript ? (
              <Link
                href={`/story/${story.slug}/transcript.vtt`}
                className={styles.inlineLink}
              >
                下載逐字稿
              </Link>
            ) : null}
          </details>
        ) : null}

        {outline.kind === "highlights" ? (
          <details className={`${styles.contentSection} ${styles.outline}`}>
            <summary className={styles.outlineSummary}>
              <Icon name="chevron-right" size={18} className={`icon-lead icon-disclosure ${styles.outlineIcon}`} />
              {HIGHLIGHT_SCENE_LABEL}
            </summary>
            <p className={styles.outlineNote}>{HIGHLIGHT_SCENE_NOTE}</p>
            <ol data-protected="text" className={styles.lines}>
              {outline.lines.map((line, i) => (
                <li key={`${story.slug}-highlight-${i}`}>{line}</li>
              ))}
            </ol>
          </details>
        ) : null}

        {characters.length > 0 ? (
          <section
            className={styles.contentSection}
            aria-labelledby="characters-heading"
          >
            <h2 id="characters-heading" className={styles.sectionHeading}>
              出場角色
            </h2>
            <CharacterCastBar characters={characters} />
          </section>
        ) : null}

        <StoryCoListen
          story={story}
          className={`${styles.contentSection} ${styles.outline} ${styles.coListen}`}
          summaryClassName={styles.outlineSummary}
          iconClassName={styles.outlineIcon}
        />
        {hasParentCoListen ? <OpenDetailsOnHash id={STORY_CO_LISTEN_ID} /> : null}

        <aside className={styles.rights} aria-labelledby="story-rights-heading">
          <strong id="story-rights-heading">一起守護車車遊樂園的原創故事</strong>
          <p>
            故事和插畫都是我們用心創作的作品。
            <br />
            請勿擅自截圖、複製或轉載。
            <br />
            喜歡故事，歡迎分享連結給朋友！
          </p>
          <Link className={styles.inlineLink} href="/legal#permission">授權說明</Link>
        </aside>

        <RelatedStories
          stories={related}
          nextStory={nextStory}
          zone={story.zoneId ? <ZoneBadge zoneId={story.zoneId} /> : null}
        />
      </article>

      <SiteFooter compact campaign={story.slug} />
    </main>
  );
}
