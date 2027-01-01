import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStory, getNextStory, getStories } from "@/data/content";
import { storyPlayMetadata } from "@/lib/story/story-metadata";
import { storyDisplayTitle } from "@/lib/story/story-title";
import { getSubtitles } from "@/lib/story/subtitles";
import { storyPlayCoverPreloads, storyPlayImages } from "@/lib/player/story-play-image";
import { storyAudioUrl } from "@/lib/story/story-utils";
import StoryPlayer from "@/components/player/StoryPlayerClient";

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
  return storyPlayMetadata(story);
}

export default async function StoryPlayPage({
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
  const subtitles = getSubtitles(story.slug);
  const images = storyPlayImages(story, Boolean(subtitles?.length));
  const coverPreloads = storyPlayCoverPreloads(images[0]);

  return (
    <main data-deferred-brand-font="story-play">
      {coverPreloads.map(({ href, type, media }) => (
        <link key={href} rel="preload" as="image" href={href} type={type} media={media} fetchPriority="high" />
      ))}
      <StoryPlayer
      slug={story.slug}
      // 可見主標：頂欄與鎖屏都塞不下目錄用的完整標題（會截成「大黃卡車的運…」）。
      // 完整標題仍由 generateMetadata 供給 <title>／OG；播放頁本身是 noindex。
      title={storyDisplayTitle(story)}
      color={story.color}
      images={images}
      audio={storyAudioUrl(story.slug, story.audio)}
      captions={story.captions}
      captionTimes={story.captionTimes}
      subtitles={subtitles ?? undefined}
      backHref={`/story/${story.slug}`}
      nextStorySlug={nextStory?.slug}
      nextStoryTitle={nextStory ? storyDisplayTitle(nextStory) : undefined}
      reflectionPrompt={story.reflectionPrompt}
      durationLabel={story.duration}
    />
    </main>
  );
}
