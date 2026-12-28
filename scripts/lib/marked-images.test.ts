import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { watermarkBox, watermarkTone } from "./marked-image-render";
import { ensureMarkedImages, INSET_OVERRIDES, listMarkedSources, markedSource, missingMarkedImages } from "./marked-images";

const PUBLIC_DIR = join(process.cwd(), "public");

describe("署名位置", () => {
  it("預設寬 12%，離右緣與下緣各 5%", () => {
    const box = watermarkBox({ width: 1000, height: 800 }, markedSource("/stories/ep-1/02.jpg"));
    expect(box.width).toBe(120);
    expect(box.left + box.width).toBe(950);
    expect(box.top + box.height).toBe(760);
  });

  it("角色圖落在正方形裁切後看得到的範圍", () => {
    const box = watermarkBox({ width: 1200, height: 800 }, markedSource("/characters/a.jpg"));
    expect(box.left + box.width).toBe(960);
    expect(box.top + box.height).toBe(760);
  });
});

describe("逐張指定的位置", () => {
  it("都對得到現有的圖，換檔名或刪圖時要一起改", () => {
    const sources = new Set(listMarkedSources(PUBLIC_DIR).map(({ src }) => src));
    for (const src of Object.keys(INSET_OVERRIDES)) expect(sources).toContain(src);
  });
});

describe("署名顏色", () => {
  it("暗底用暖白、亮底用深咖啡", () => {
    expect(watermarkTone(20).color).toBe("#fff8ed");
    expect(watermarkTone(240).color).toBe("#3a2410");
  });

  it("透明度都在 25%–35%，反差小的比較深", () => {
    for (let background = 0; background <= 255; background++) {
      const { opacity } = watermarkTone(background);
      expect(opacity).toBeGreaterThanOrEqual(0.25);
      expect(opacity).toBeLessThanOrEqual(0.35);
    }
    expect(watermarkTone(145).opacity).toBeGreaterThan(watermarkTone(0).opacity);
  });
});

describe("listMarkedSources", () => {
  it("涵蓋角色與每集插圖；首頁與內頁主圖不加署名，也不含已產出的展示圖", () => {
    const sources = listMarkedSources(PUBLIC_DIR).map(({ src }) => src);
    expect(sources.every((src) => /^\/(?:characters|stories)\//.test(src))).toBe(true);
    expect(sources).toContain("/stories/ep-39/01.jpg");
    expect(sources.some((src) => src.startsWith("/characters/"))).toBe(true);
    expect(sources.some((src) => src.includes("/marked/"))).toBe(false);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it("故事封面才有手機版", () => {
    const mobile = listMarkedSources(PUBLIC_DIR)
      .filter(({ outputs }) => outputs.some(({ suffix }) => suffix === "-mobile.avif"))
      .map(({ src }) => src);
    expect(mobile).toContain("/stories/ep-39/01.jpg");
    expect(mobile).not.toContain("/stories/ep-39/02.jpg");
  });
});

describe("ensureMarkedImages", () => {
  let root: string;
  let publicDir: string;
  let cacheDir: string;
  const cover = () => join(publicDir, "stories/ep-1/01.jpg");
  const marked = (name: string) => join(publicDir, "stories/ep-1/marked", name);
  const run = () => ensureMarkedImages({ publicDir, cacheDir });

  const paint = (color: string) =>
    sharp({ create: { width: 640, height: 480, channels: 3, background: color } }).jpeg().toBuffer();

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), "marked-images-"));
    publicDir = join(root, "public");
    cacheDir = join(root, "cache");
    const image = await paint("#446688");
    mkdirSync(join(publicDir, "stories/ep-1"), { recursive: true });
    writeFileSync(cover(), image);
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("產出四種格式、原圖不變，署名只改到右下角", async () => {
    const before = readFileSync(cover());
    await run();
    expect(readdirSync(marked("")).sort()).toEqual(["01-mobile.avif", "01.avif", "01.jpg", "01.webp"]);
    expect(readFileSync(cover()).equals(before)).toBe(true);

    const spread = async (region: { left: number; top: number; width: number; height: number }) => {
      const { channels } = await sharp(await sharp(marked("01.jpg")).extract(region).toBuffer()).stats();
      return channels[0]!.stdev;
    };
    const box = watermarkBox({ width: 640, height: 480 }, markedSource("/stories/ep-1/01.jpg"));
    expect(await spread(box)).toBeGreaterThan(5);
    expect(await spread({ left: 0, top: 0, width: 400, height: 400 })).toBeLessThan(1);
  });

  it("重跑用快取；換了原圖只重做那一張", async () => {
    const first = await run();
    expect(first.rendered).toBe(first.total);
    expect((await run()).rendered).toBe(0);

    writeFileSync(cover(), await paint("#884422"));
    const old = readFileSync(marked("01.jpg"));
    expect((await run()).rendered).toBe(1);
    expect(readFileSync(marked("01.jpg")).equals(old)).toBe(false);
  });

  it("展示圖被刪掉時從快取補回；30 天沒用到的快取會清掉", async () => {
    await run();
    rmSync(marked(""), { recursive: true });
    const stale = join(cacheDir, "stale.jpg");
    writeFileSync(stale, "x");
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    utimesSync(stale, old, old);
    expect((await run()).rendered).toBe(0);
    expect(statSync(marked("01.avif")).size).toBeGreaterThan(0);
    expect(readdirSync(cacheDir)).not.toContain("stale.jpg");
  });

  it("missingMarkedImages 找出頁面用到但沒產出的圖", async () => {
    await run();
    const pages = [
      ["a.html", '<img src="/_next/image?url=%2Fstories%2Fep-1%2Fmarked%2F01.jpg&w=640"><source srcset="/stories/ep-1/marked/01-mobile.avif 960w">'],
      ["b.html", '<img src="/stories/ep-1/marked/09.jpg">'],
    ] as const;
    expect(missingMarkedImages(pages, publicDir)).toEqual(["找不到展示圖 /stories/ep-1/marked/09.jpg"]);
    expect(missingMarkedImages([["c.html", "<p>沒有圖</p>"]], publicDir)).toHaveLength(1);
  });
});
