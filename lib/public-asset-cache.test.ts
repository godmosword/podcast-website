import { describe, expect, it } from "vitest";
import {
  PUBLIC_AUDIO_CACHE_CONTROL,
  PUBLIC_IMAGE_CACHE_CONTROL,
  publicAssetCacheControl,
} from "./public-asset-cache";

describe("publicAssetCacheControl", () => {
  it("圖片與音檔有可重用的快取，而且不是 immutable", () => {
    expect(publicAssetCacheControl("/stories/ep-41/audio.mp3")).toBe(
      PUBLIC_AUDIO_CACHE_CONTROL,
    );
    expect(publicAssetCacheControl("/landing/segment-stories.jpg")).toBe(
      PUBLIC_IMAGE_CACHE_CONTROL,
    );
    expect(publicAssetCacheControl("/photo.jpeg")).toBe(PUBLIC_IMAGE_CACHE_CONTROL);
    expect(publicAssetCacheControl("/mascot.png")).toBe(PUBLIC_IMAGE_CACHE_CONTROL);
    expect(publicAssetCacheControl("/hero-home-v2.avif")).toBe(PUBLIC_IMAGE_CACHE_CONTROL);
    expect(publicAssetCacheControl("/hero-home.webp")).toBe(PUBLIC_IMAGE_CACHE_CONTROL);
    expect(publicAssetCacheControl("/brand/spotify.svg")).toBe(PUBLIC_IMAGE_CACHE_CONTROL);
    expect(PUBLIC_IMAGE_CACHE_CONTROL).not.toContain("immutable");
    expect(PUBLIC_AUDIO_CACHE_CONTROL).not.toContain("immutable");
    expect(PUBLIC_IMAGE_CACHE_CONTROL).toContain("stale-while-revalidate");
    expect(PUBLIC_AUDIO_CACHE_CONTROL).toContain("stale-while-revalidate");
  });

  it("HTML、動態路由、雜湊靜態檔與逐字稿維持原本的快取策略", () => {
    expect(publicAssetCacheControl("/")).toBeNull();
    expect(publicAssetCacheControl("/legal")).toBeNull();
    expect(publicAssetCacheControl("/stories")).toBeNull();
    expect(publicAssetCacheControl("/story/ep-41")).toBeNull();
    expect(publicAssetCacheControl("/story/ep-41/play")).toBeNull();
    expect(publicAssetCacheControl("/feed.xml")).toBeNull();
    expect(publicAssetCacheControl("/story/ep-41/transcript.vtt")).toBeNull();
    expect(publicAssetCacheControl("/_next/static/media/foo.abc123.png")).toBeNull();
    expect(publicAssetCacheControl("/_next/static/chunks/app.js")).toBeNull();
    expect(publicAssetCacheControl("/notmp3")).toBeNull();
  });
});
