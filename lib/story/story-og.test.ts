import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getCatalogStories, storiesByNewest } from "@/data/content";
import {
  createStoryOgImage,
  storyOgContentType,
  storyOgCoverFile,
  storyOgCoverSrc,
  storyOgImagePath,
  storyOgCastLine,
  storyOgImageSize,
} from "./story-og";

describe("story og", () => {
  it("exports 1200×630 PNG metadata", () => {
    expect(storyOgImageSize).toEqual({ width: 1200, height: 630 });
    expect(storyOgContentType).toBe("image/png");
  });

  it("storyOgImagePath 指向動態 route", () => {
    expect(storyOgImagePath("ep-18")).toBe("/story/ep-18/opengraph-image");
  });

  it("createStoryOgImage 回傳非空 PNG", async () => {
    const story = storiesByNewest()[0];
    const res = await createStoryOgImage(story);
    expect(res).toBeTruthy();
    const buf = await (res as Response).arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(1000);
  });

  it("ep-18 之後的集也帶得到封面（以前只剩「CAR」佔位框）", () => {
    for (const slug of ["ep-1", "ep-19", "ep-41"]) {
      const story = getCatalogStories().find((s) => s.slug === slug);
      expect(story, slug).toBeTruthy();
      expect(storyOgCoverSrc(story!), slug).toMatch(/^data:image\/jpeg;base64,\/9j\//);
    }
  });

  it("目錄裡每一集只要 01.jpg 在，分享圖就帶得到封面", () => {
    const missing = getCatalogStories()
      .filter((s) => s.pageCount > 0)
      .filter((s) => existsSync(join(process.cwd(), "public/stories", s.slug, "01.jpg")))
      .filter((s) => storyOgCoverSrc(s) === null)
      .map((s) => s.slug);
    expect(missing).toEqual([]);
  });

  it("封面路徑只接受 ep-數字，而且不接 process.cwd()（避免 tracing 打包整個 public/）", () => {
    expect(storyOgCoverFile("ep-41")).toBe("public/stories/ep-41/01.jpg");
    expect(storyOgCoverFile("ep-1/../../etc")).toBeNull();
    expect(storyOgCoverFile("../ep-1")).toBeNull();
    const ogCode = readFileSync(join(process.cwd(), "lib/story/story-og.tsx"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(ogCode).not.toMatch(/process\.cwd\(\)|join\([^)]*["']public["']/);
  });

  it("分享圖角色名單不放主持人，讓位給該集主角", () => {
    expect(storyOgCastLine("ep-13")).toBe("香香 · 阿酷");
    expect(storyOgCastLine("ep-1")).toBe("沃特");
    expect(storyOgCastLine("ep-15")).toBe("鈴鈴 · 多多 · 小紅");
  });
});
