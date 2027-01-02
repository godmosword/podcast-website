import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryPlayer from "@/components/player/StoryPlayerClient";
import { getStory } from "@/data/content";
import { englishNextStory, englishStories, englishStory, englishStoryEntry } from "@/data/en/catalog";
import { EN_STORY } from "@/data/en/site";
import { fill } from "@/lib/i18n/locale";
import { storyPlayCoverPreloads, storyPlayImages } from "@/lib/player/story-play-image";
import { storyAudioUrl } from "@/lib/story/story-utils";
import { getSubtitles } from "@/lib/story/subtitles";

type StoryPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return englishStories().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = englishStoryEntry(slug);
  if (!englishStory(slug) || !entry) return { title: EN_STORY.notFoundTitle };
  return {
    title: fill(EN_STORY.playTitle, { title: entry.title }),
    description: fill(EN_STORY.metaDescription, { blurb: entry.blurb }),
    alternates: { canonical: `/en/story/${slug}` },
    robots: { index: false, follow: true },
  };
}

/** 音檔、插圖與字幕都是中文原版，只有標題、提問與播放器按鈕是英文。 */
export default async function EnglishStoryPlayPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const story = englishStory(slug);
  const zhStory = getStory(slug);
  if (!story || !zhStory) notFound();

  const nextStory = englishNextStory(slug);
  const subtitles = getSubtitles(slug);
  const images = storyPlayImages(zhStory, Boolean(subtitles?.length));

  return (
    <main data-deferred-brand-font="story-play">
      {storyPlayCoverPreloads(images[0]).map(({ href, type, media }) => (
        <link key={href} rel="preload" as="image" href={href} type={type} media={media} fetchPriority="high" />
      ))}
      <StoryPlayer
        slug={slug}
        title={story.title}
        color={story.color}
        images={images}
        audio={storyAudioUrl(slug, story.audio)}
        captions={zhStory.captions}
        captionTimes={zhStory.captionTimes}
        subtitles={subtitles ?? undefined}
        backHref={`/en/story/${slug}`}
        nextStorySlug={nextStory?.slug}
        nextStoryTitle={nextStory?.title}
        reflectionPrompt={story.reflectionPrompt}
        durationLabel={story.duration}
      />
    </main>
  );
}
