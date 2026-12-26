/**
 * 帶署名的展示圖。原圖不動，成品放在同層的 `marked/`（gitignore），每次 build 前產生。
 * 一律從原圖做，所以重跑不會重複加印。頁面用 `lib/marked-image.ts` 換路徑。
 */
import { createHash } from "node:crypto";
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { LANDING_SEGMENTS } from "../../data/landing-segments";
import { markedImage } from "../../lib/marked-image";
import { STORY_COVER_MOBILE_WIDTH } from "../../lib/story-play-image";
import { LCP_AVIF_QUALITY, qualityFor } from "./lcp-image-optimize";
import { drawWatermark, encode, type Inset, type Output, type Placement } from "./marked-image-render";

const HERE = dirname(fileURLToPath(import.meta.url));
const WATERMARK_FILE = join(HERE, "brand-watermark.svg");
const RENDER_FILE = join(HERE, "marked-image-render.ts");
const JPG_QUALITY = 90;
/** 沒再用到的快取留這麼久，換分支來回時不用重做。 */
const CACHE_KEEP_MS = 30 * 24 * 60 * 60 * 1000;

const DEFAULT_INSET: Inset = { right: 0.05, bottom: 0.05 };
/** 首頁直版圖會依螢幕裁掉四周，下緣還有文字和按鈕，署名往內放才看得到。 */
const LANDING_PORTRAIT_INSET: Inset = { right: 0.16, bottom: 0.17 };
/** 右下角是角色或主要道具的圖，改放右上方的天空（各種螢幕都裁不到的位置）。 */
const SKY_INSET: Inset = { right: 0.29, bottom: 0.83 };
/** 預設位置會壓到角色、圖上的字，或背景一半亮一半暗看不清楚的圖，逐張指定。 */
export const INSET_OVERRIDES: Readonly<Record<string, Inset>> = {
  "/landing/segment-stories.jpg": SKY_INSET,
  "/landing/segment-health.jpg": SKY_INSET,
  "/landing/segment-picture-books.jpg": SKY_INSET,
  "/landing/segment-picture-books-portrait.jpg": SKY_INSET,
  "/stories/ep-10/01.jpg": { right: 0.27, bottom: 0.05 },
  "/stories/ep-13/12.jpg": { right: 0.05, bottom: 0.13 },
  "/stories/ep-13/13.jpg": { right: 0.83, bottom: 0.05 },
  "/stories/ep-15/01.jpg": { right: 0.83, bottom: 0.04 },
  "/stories/ep-18/01.jpg": { right: 0.05, bottom: 0.025 },
  "/stories/ep-22/04.jpg": { right: 0.02, bottom: 0.05 },
};

function insetFor(src: string): Inset {
  return INSET_OVERRIDES[src] ?? (src.startsWith("/landing/") ? LANDING_PORTRAIT_INSET : DEFAULT_INSET);
}

export type MarkedSource = Placement & { src: string; outputs: Output[] };

/** 手機版 AVIF：寬度與畫質跟現有手機圖一致，首圖不能因為加署名變大。 */
function mobileOutput(src: string): Output[] {
  const spec = /^\/stories\/[^/]+\/01\.jpg$/.test(src)
    ? { width: STORY_COVER_MOBILE_WIDTH, quality: LCP_AVIF_QUALITY }
    : src === "/hero-home-v2.jpg"
      ? { width: 768, quality: LCP_AVIF_QUALITY }
      : src === "/landing/segment-stories-portrait.jpg"
        ? { width: 1024, quality: 32 }
        : null;
  return spec ? [{ suffix: "-mobile.avif", format: "avif", ...spec }] : [];
}

export function markedSource(src: string): MarkedSource {
  const character = src.startsWith("/characters/");
  const quality = qualityFor(src);
  const jpg: Output = { suffix: ".jpg", format: "jpg", quality: JPG_QUALITY };
  return {
    src,
    inset: insetFor(src),
    squareCrop: character,
    outputs: character
      ? [jpg]
      : [
          jpg,
          { suffix: ".webp", format: "webp", quality: quality.webp },
          { suffix: ".avif", format: "avif", quality: quality.avif },
          ...mobileOutput(src),
        ],
  };
}

export function listMarkedSources(publicDir: string): MarkedSource[] {
  const names = (dir: string) => (existsSync(join(publicDir, dir)) ? readdirSync(join(publicDir, dir)).sort() : []);
  return [
    "/hero-home-v2.jpg",
    ...LANDING_SEGMENTS.flatMap(({ heroImage, heroImagePortrait }) => [heroImage, heroImagePortrait]),
    ...names("characters").filter((name) => name.endsWith(".jpg")).map((name) => `/characters/${name}`),
    ...names("stories")
      .filter((slug) => /^ep-\d+$/.test(slug))
      .flatMap((slug) =>
        names(`stories/${slug}`).filter((name) => /^\d{2}\.jpg$/.test(name)).map((name) => `/stories/${slug}/${name}`),
      ),
  ]
    .filter((src): src is string => Boolean(src))
    .map(markedSource);
}

/** 寫到暫存檔再改名：build 中途被砍掉，也不會留下壞檔被下次當成快取。 */
function writeAtomic(path: string, data: Buffer): void {
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, data);
  renameSync(temporary, path);
}

function pruneCache(cacheDir: string, now: number): void {
  for (const name of readdirSync(cacheDir)) {
    const path = join(cacheDir, name);
    if (now - statSync(path).mtimeMs > CACHE_KEEP_MS) rmSync(path, { force: true });
  }
}

const MARKED_URL = /\/(?:stories\/[^/\s"'?&]+\/)?marked\/[\w./-]+\.(?:jpg|webp|avif)/g;

/** 頁面用到、但 public 裡沒有的展示圖。漏產圖的 build 會照樣成功，使用者只會看到破圖。 */
export function missingMarkedImages(pages: Iterable<readonly [string, string]>, publicDir: string): string[] {
  const used = new Set<string>();
  for (const [, content] of pages) {
    for (const [url] of content.replaceAll(/%2F/gi, "/").matchAll(MARKED_URL)) used.add(url);
  }
  if (used.size === 0) return ["產物裡沒有任何帶署名的展示圖"];
  return [...used].filter((url) => !existsSync(join(publicDir, url))).map((url) => `找不到展示圖 ${url}`);
}

/** 產生全部展示圖。快取以「原圖內容＋位置與規格＋署名畫法」為鍵，有變的才重做。 */
export async function ensureMarkedImages(options: {
  publicDir: string;
  cacheDir: string;
}): Promise<{ total: number; rendered: number }> {
  const { publicDir, cacheDir } = options;
  const svg = readFileSync(WATERMARK_FILE, "utf8");
  const version = createHash("sha256")
    .update(svg)
    .update(readFileSync(RENDER_FILE))
    .update(JSON.stringify(sharp.versions))
    .digest("hex");
  const now = new Date();
  mkdirSync(cacheDir, { recursive: true });
  const sources = listMarkedSources(publicDir);
  let rendered = 0;

  async function ensure(source: MarkedSource): Promise<void> {
    const input = readFileSync(join(publicDir, source.src));
    const key = createHash("sha256").update(version).update(JSON.stringify(source)).update(input).digest("hex");
    const cached = (output: Output) => join(cacheDir, key + output.suffix);
    if (!source.outputs.every((output) => existsSync(cached(output)))) {
      const raw = await drawWatermark(input, source, svg);
      for (const output of source.outputs) writeAtomic(cached(output), await encode(raw, output));
      rendered++;
    }
    const base = join(publicDir, markedImage(source.src).replace(/\.jpg$/, ""));
    mkdirSync(dirname(base), { recursive: true });
    for (const output of source.outputs) {
      utimesSync(cached(output), now, now);
      copyFileSync(cached(output), base + output.suffix, constants.COPYFILE_FICLONE);
    }
  }

  const queue = sources.values();
  await Promise.all(
    Array.from({ length: availableParallelism() }, async () => {
      for (const source of queue) await ensure(source);
    }),
  );
  pruneCache(cacheDir, now.getTime());
  return { total: sources.length, rendered };
}
