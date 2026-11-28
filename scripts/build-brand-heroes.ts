/**
 * 內頁品牌圖與分享卡（ART-06，零生圖費）。
 *
 *   npm run build:brand-heroes
 *
 * - hero-home-v2：由直式故事段裁 4:5，避開書法字與真實天空。
 * - og-home-v2：由橫式故事段做成 1200×630 純圖，不加字。
 */
import { join } from "node:path";
import sharp from "sharp";
import { ROOT } from "./lib/transcribe-core";
import { writeModernSiblings, writeWidthLimitedAvif } from "./lib/lcp-image-optimize";

const PUBLIC_DIR = join(ROOT, "public");
const PORTRAIT = join(PUBLIC_DIR, "landing/segment-stories-portrait.jpg");
const LANDSCAPE = join(PUBLIC_DIR, "landing/segment-stories.jpg");
const HERO = join(PUBLIC_DIR, "hero-home-v2.jpg");
const HERO_MOBILE = join(PUBLIC_DIR, "hero-home-v2-mobile.avif");
const OG = join(PUBLIC_DIR, "og-home-v2.jpg");

async function buildHero(): Promise<void> {
  const meta = await sharp(PORTRAIT).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width !== 1024 || height !== 1536) {
    throw new Error(`直式故事段應為 1024×1536，目前是 ${width}×${height}`);
  }
  const cropH = Math.round((width * 5) / 4);
  const top = Math.round(height * 0.02);
  if (top + cropH > height) {
    throw new Error(`4:5 裁切超出直式故事段：top ${top} + ${cropH} > ${height}`);
  }
  await sharp(PORTRAIT)
    .extract({ left: 0, top, width, height: cropH })
    .jpeg({ quality: 84 })
    .toFile(HERO);
  await writeModernSiblings(HERO);
  await writeWidthLimitedAvif(HERO, HERO_MOBILE, 768);
  const out = await sharp(HERO).metadata();
  console.log(`✓ hero-home-v2.jpg ${out.width}×${out.height}（自直式 y=${top} 起裁 ${cropH}px）`);
}

async function buildOg(): Promise<void> {
  const resized = await sharp(LANDSCAPE)
    .resize(1200, 675, { fit: "cover", position: "centre" })
    .toBuffer();
  let quality = 82;
  let buffer = await sharp(resized)
    .extract({ left: 0, top: 45, width: 1200, height: 630 })
    .jpeg({ quality })
    .toBuffer();
  while (buffer.length > 300 * 1024 && quality > 60) {
    quality -= 4;
    buffer = await sharp(resized)
      .extract({ left: 0, top: 45, width: 1200, height: 630 })
      .jpeg({ quality })
      .toBuffer();
  }
  if (buffer.length > 300 * 1024) {
    throw new Error(`og-home-v2.jpg 仍大於 300KB（${buffer.length} bytes）`);
  }
  await sharp(buffer).toFile(OG);
  const meta = await sharp(OG).metadata();
  console.log(
    `✓ og-home-v2.jpg ${meta.width}×${meta.height} ${Math.round(buffer.length / 1024)}KB q=${quality}`,
  );
}

async function main(): Promise<void> {
  await buildHero();
  await buildOg();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
