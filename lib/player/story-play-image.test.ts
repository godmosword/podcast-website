import { describe, expect, it } from "vitest";
import {
  isStoryCoverRaster,
  isStoryPlayRaster,
  storyIdleCacheUrls,
  storyPlaybackProtectUrls,
  storyCoverMobileAvif,
  storyPlayCoverPreloads,
  storyPlayImageSources,
  storyPlayImages,
} from "./story-play-image";

describe("story-play-image", () => {
  it("只把 01.jpg 當封面現代格式（SW extras）", () => {
    expect(isStoryCoverRaster("/stories/ep-3/01.jpg")).toBe(true);
    expect(isStoryCoverRaster("/stories/ep-3/02.jpg")).toBe(false);
    expect(isStoryCoverRaster("/games/v2/hub/hero-desktop.webp")).toBe(false);
  });

  it("播放頁所有 NN.jpg 都走 picture 現代格式", () => {
    expect(isStoryPlayRaster("/stories/ep-3/01.jpg")).toBe(true);
    expect(isStoryPlayRaster("/stories/ep-3/02.jpg")).toBe(true);
    expect(isStoryPlayRaster("/stories/ep-23/26.jpg")).toBe(true);
    expect(isStoryPlayRaster("/games/v2/hub/hero-desktop.webp")).toBe(false);
  });

  it("播放頁封面預載：手機抓小張、其他抓原尺寸，兩條的條件不重疊；非圖檔不預載", () => {
    expect(storyPlayCoverPreloads("/stories/ep-39/01.jpg")).toEqual([
      { href: "/stories/ep-39/01-mobile.avif", type: "image/avif", media: "(max-width: 599px), (max-height: 499px)" },
      { href: "/stories/ep-39/01.avif", type: "image/avif", media: "(min-width: 600px) and (min-height: 500px)" },
    ]);
    expect(storyPlayCoverPreloads(undefined)).toEqual([]);
    expect(storyPlayCoverPreloads("/games/cover.webp")).toEqual([]);
  });

  it("播放頁插圖：多圖集照頁數，單圖集看有沒有字幕決定要不要複製封面", () => {
    const names = (paths: string[]) => paths.map((path) => path.split("/").at(-1));
    expect(names(storyPlayImages({ slug: "ep-3", pageCount: 3, captions: [] }, true))).toEqual([
      "01.jpg",
      "02.jpg",
      "03.jpg",
    ]);
    const single = { slug: "ep-8", pageCount: 1, captions: ["一", "二"] };
    expect(names(storyPlayImages(single, true))).toEqual(["01.jpg"]);
    expect(names(storyPlayImages(single, false))).toEqual(["01.jpg", "01.jpg"]);
    expect(names(storyPlayImages({ ...single, captions: [] }, false))).toEqual(["01.jpg"]);
  });

  it("手機版只有封面有，後續幕沒有", () => {
    expect(storyCoverMobileAvif("/stories/ep-3/01.jpg")).toBe("/stories/ep-3/01-mobile.avif");
    expect(storyCoverMobileAvif("/stories/ep-3/02.jpg")).toBeNull();
    expect(storyCoverMobileAvif("/games/cover.webp")).toBeNull();
  });

  it("封面來源對齊同目錄 avif／webp", () => {
    expect(storyPlayImageSources("/stories/ep-3/01.jpg")).toEqual({
      jpg: "/stories/ep-3/01.jpg",
      webp: "/stories/ep-3/01.webp",
      avif: "/stories/ep-3/01.avif",
    });
    expect(storyPlayImageSources("/stories/ep-3/02.jpg")).toEqual({
      jpg: "/stories/ep-3/02.jpg",
      webp: "/stories/ep-3/02.webp",
      avif: "/stories/ep-3/02.avif",
    });
  });

  it("PLAYBACK_ACTIVE 保護音檔與所有現代格式，但不表示要立刻下載", () => {
    expect(
      storyPlaybackProtectUrls("/stories/ep-3/audio.mp3", [
        "/stories/ep-3/01.jpg",
        "/stories/ep-3/02.jpg",
      ]),
    ).toEqual([
      "/stories/ep-3/audio.mp3",
      "/stories/ep-3/01.jpg",
      "/stories/ep-3/02.jpg",
      "/stories/ep-3/01.avif",
      "/stories/ep-3/01.webp",
      "/stories/ep-3/01-mobile.avif",
      "/stories/ep-3/02.avif",
      "/stories/ep-3/02.webp",
    ]);
  });

  it("CACHE_STORY idle 只排 current±1 以外的 AVIF，不含 MP3／JPG", () => {
    expect(
      storyIdleCacheUrls(
        [
          "/stories/ep-3/01.jpg",
          "/stories/ep-3/02.jpg",
          "/stories/ep-3/03.jpg",
          "/stories/ep-3/04.jpg",
        ],
        0,
      ),
    ).toEqual(["/stories/ep-3/03.avif", "/stories/ep-3/04.avif"]);
    expect(storyIdleCacheUrls(["/stories/ep-26/01.jpg"], 0)).toEqual([]);
  });
});
