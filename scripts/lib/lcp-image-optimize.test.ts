import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  listLcpJpgTargets,
  siblingNeedsRewrite,
  verifyModernSiblings,
  writeModernSiblings,
} from "./lcp-image-optimize";

describe("listLcpJpgTargets", () => {
  it("含 landing hero、hero-home 與各集全部插圖 JPG", () => {
    const publicDir = join(process.cwd(), "public");
    const targets = listLcpJpgTargets(publicDir);
    expect(targets.some((p) => p.endsWith("hero-home.jpg"))).toBe(true);
    expect(targets.some((p) => p.endsWith("hero-home-v2.jpg"))).toBe(true);
    expect(targets.some((p) => p.endsWith(`${join("feedback", "hero.jpg")}`))).toBe(
      true,
    );
    expect(targets.some((p) => p.includes("segment-stories"))).toBe(true);
    expect(targets.some((p) => p.endsWith(`${join("stories", "ep-3", "01.jpg")}`))).toBe(
      true,
    );
    expect(targets.some((p) => p.endsWith(`${join("stories", "ep-3", "02.jpg")}`))).toBe(
      true,
    );
  });
});

describe("siblingNeedsRewrite", () => {
  it("尺寸已齊時預設跳過，--force 仍重壓", () => {
    expect(siblingNeedsRewrite(true, false)).toBe(false);
    expect(siblingNeedsRewrite(true, true)).toBe(true);
    expect(siblingNeedsRewrite(false, false)).toBe(true);
  });
});

describe("verifyModernSiblings / writeModernSiblings", () => {
  it("缺 AVIF／WebP 為 false，寫入後同尺寸通過", async () => {
    const dir = mkdtempSync(join(tmpdir(), "lcp-opt-"));
    const jpg = join(dir, "01.jpg");
    try {
      await sharp({
        create: { width: 8, height: 8, channels: 3, background: "#aabbcc" },
      })
        .jpeg()
        .toFile(jpg);
      expect(await verifyModernSiblings(jpg)).toBe(false);
      await writeModernSiblings(jpg);
      expect(await verifyModernSiblings(jpg)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("故事封面換圖（--force）時，手機版跟著重壓；小於 960 的圖不放大；後續幕沒有手機版", async () => {
    const dir = mkdtempSync(join(tmpdir(), "stories-"));
    const story = join(dir, "stories", "ep-1");
    mkdirSync(story, { recursive: true });
    const paint = (name: string, background: string) =>
      sharp({ create: { width: 600, height: 600, channels: 3, background } }).jpeg().toFile(join(story, name));
    try {
      await paint("01.jpg", "#ff0000");
      await paint("02.jpg", "#ff0000");
      await writeModernSiblings(join(story, "01.jpg"));
      await writeModernSiblings(join(story, "02.jpg"));
      expect(existsSync(join(story, "02-mobile.avif"))).toBe(false);
      expect((await sharp(join(story, "01-mobile.avif")).metadata()).width).toBe(600);
      expect(await verifyModernSiblings(join(story, "01.jpg"))).toBe(true);

      await paint("01.jpg", "#0000ff");
      await writeModernSiblings(join(story, "01.jpg"));
      const { channels } = await sharp(join(story, "01-mobile.avif")).stats();
      expect(channels[2]!.mean).toBeGreaterThan(channels[0]!.mean);

      await sharp({ create: { width: 600, height: 400, channels: 3, background: "#0000ff" } })
        .avif()
        .toFile(join(story, "01-mobile.avif"));
      expect(await verifyModernSiblings(join(story, "01.jpg")), "比例不同").toBe(false);

      rmSync(join(story, "01-mobile.avif"));
      expect(await verifyModernSiblings(join(story, "01.jpg"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("每一集的封面都有 AVIF／WebP 與手機版（播放頁 picture 不會 404）", async () => {
    const stories = join(process.cwd(), "public", "stories");
    const missing: string[] = [];
    for (const slug of readdirSync(stories)) {
      const jpg = join(stories, slug, "01.jpg");
      if (existsSync(jpg) && !(await verifyModernSiblings(jpg))) missing.push(slug);
    }
    expect(missing).toEqual([]);
  });

  it("留言牆首圖有 AVIF／WebP", async () => {
    const jpg = join(process.cwd(), "public", "feedback", "hero.jpg");
    expect(await verifyModernSiblings(jpg)).toBe(true);
  });
});
