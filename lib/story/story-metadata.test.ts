import { describe, expect, it } from "vitest";
import { getStories, storiesByNewest } from "@/data/content";
import { metadata as aboutMetadata } from "@/app/about/page";
import { metadata as adventuresMetadata } from "@/app/adventures/page";
import { metadata as charactersMetadata } from "@/app/characters/page";
import { metadata as playMapMetadata } from "@/app/for-parents/play-map/page";
import { metadata as dinoSushiMetadata } from "@/app/games/dino-sushi/page";
import { DEFAULT_OG_IMAGE } from "@/lib/site-url";
import { generateMetadata as generateStoriesMetadata } from "@/app/stories/page";
import { generateMetadata as generateTopicMetadata } from "@/app/topic/[tag]/page";
import { generateMetadata as generateVehicleMetadata } from "@/app/vehicles/[vehicle]/page";
import { hasFullTranscript } from "@/lib/story/transcript";
import { storyOgImagePath } from "@/lib/story/story-og";
import { storyDetailMetadata, storyPlayMetadata } from "./story-metadata";

describe("storyDetailMetadata", () => {
  it("含自我 canonical", () => {
    const story = storiesByNewest()[0];
    const meta = storyDetailMetadata(story);
    expect(meta.alternates?.canonical).toBe(`/story/${story.slug}`);
  });

  it("有完整逐字稿的集數 alternates 含 text/vtt", () => {
    const story = getStories().find((item) => hasFullTranscript(item));
    expect(story).toBeDefined();

    const meta = storyDetailMetadata(story!);
    const types = meta.alternates?.types as Record<string, string> | undefined;
    expect(types?.["text/vtt"]).toBe(`/story/${story!.slug}/transcript.vtt`);
  });

  it("openGraph 指向動態 OG route", () => {
    const story = storiesByNewest()[0];
    const meta = storyDetailMetadata(story);
    const images = meta.openGraph?.images;
    const first = Array.isArray(images) ? images[0] : images;
    const url =
      typeof first === "string"
        ? first
        : first && typeof first === "object" && "url" in first
          ? String(first.url)
          : "";
    expect(url).toBe(storyOgImagePath(story.slug));
  });

  it("openGraph 帶 og:url（分享時指向詳情頁本身）", () => {
    const story = storiesByNewest()[0];
    const meta = storyDetailMetadata(story);
    expect(meta.openGraph?.url).toBe(`/story/${story.slug}`);
  });
});

describe("沒有專屬分享圖的頁面用站方預設分享圖", () => {
  const imageUrl = (meta: { openGraph?: { images?: unknown } | null }) => {
    const images = meta.openGraph?.images;
    const first = Array.isArray(images) ? images[0] : images;
    return first && typeof first === "object" && "url" in first ? String(first.url) : "";
  };

  it.each([
    ["角色圖鑑", charactersMetadata],
    ["親子遊樂地圖", playMapMetadata],
    ["多多壽司屋", dinoSushiMetadata],
  ])("%s 有 og:image 與 twitter 卡", (_name, meta) => {
    expect(imageUrl(meta)).toBe(DEFAULT_OG_IMAGE);
    expect(meta.twitter && "card" in meta.twitter ? meta.twitter.card : "").toBe("summary_large_image");
    expect(meta.openGraph?.url).toBeTruthy();
  });
});

describe("storyPlayMetadata", () => {
  it("canonical 指向詳情頁且 noindex", () => {
    const story = storiesByNewest()[0];
    const meta = storyPlayMetadata(story);
    expect(meta.alternates?.canonical).toBe(`/story/${story.slug}`);
    expect(meta.robots).toMatchObject({ index: false, follow: true });
  });
});

describe("static page metadata canonical", () => {
  it("全部故事", async () => {
    const storiesMetadata = await generateStoriesMetadata();
    expect(storiesMetadata.alternates?.canonical).toBe("/stories");
  });

  it("關於我們", () => {
    expect(aboutMetadata.alternates?.canonical).toBe("/about");
  });

  it("宇宙地圖", () => {
    expect(adventuresMetadata.alternates?.canonical).toBe("/adventures");
  });
});

describe("dynamic page metadata canonical", () => {
  it("主題頁 encode 中文 tag", async () => {
    const meta = await generateTopicMetadata({
      params: Promise.resolve({ tag: encodeURIComponent("安全") }),
    });
    expect(meta.alternates?.canonical).toBe(`/topic/${encodeURIComponent("安全")}`);
  });

  it("睡前主題頁已下架", async () => {
    const meta = await generateTopicMetadata({
      params: Promise.resolve({ tag: encodeURIComponent("睡前") }),
    });
    expect(meta.title).toBe("找不到主題");
    expect(meta.alternates?.canonical).toBeUndefined();
  });

  it("車種頁 encode 中文 vehicle", async () => {
    const meta = await generateVehicleMetadata({
      params: Promise.resolve({ vehicle: encodeURIComponent("恐龍車") }),
    });
    expect(meta.alternates?.canonical).toBe(
      `/vehicles/${encodeURIComponent("恐龍車")}`,
    );
  });
});
