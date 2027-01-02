import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { STORY_COVER_MOBILE_WIDTH, storyCoverMobileAvif } from "../../lib/player/story-play-image";

const LCP_WEBP_QUALITY = 82;
export const LCP_AVIF_QUALITY = 50;
/** 播放頁角色插圖：比 landing hero 略高，避免臉部糊掉。 */
const STORY_COVER_WEBP_QUALITY = 84;
const STORY_COVER_AVIF_QUALITY = 62;

const STORY_ILLUSTRATION_JPG_RE = /\/stories\/[^/]+\/\d{2}\.jpe?g$/i;

function jpgSiblingPaths(jpgPath: string): { webp: string; avif: string } {
  const base = jpgPath.replace(/\.jpe?g$/i, "");
  return { webp: `${base}.webp`, avif: `${base}.avif` };
}

export function qualityFor(jpgPath: string): { webp: number; avif: number } {
  const normalized = jpgPath.replace(/\\/g, "/");
  if (
    STORY_ILLUSTRATION_JPG_RE.test(normalized) ||
    normalized.endsWith("/feedback/hero.jpg")
  ) {
    return { webp: STORY_COVER_WEBP_QUALITY, avif: STORY_COVER_AVIF_QUALITY };
  }
  return { webp: LCP_WEBP_QUALITY, avif: LCP_AVIF_QUALITY };
}

/** 故事封面 01.jpg 的手機版路徑；其他圖回 null。 */
function coverMobilePath(jpgPath: string): string | null {
  return storyCoverMobileAvif(jpgPath.replace(/\\/g, "/"));
}

async function mobileCoverOk(jpgPath: string): Promise<boolean> {
  const mobile = coverMobilePath(jpgPath);
  if (!mobile) return true;
  if (!existsSync(mobile)) return false;
  const [source, out] = await Promise.all([sharp(jpgPath).metadata(), sharp(mobile).metadata()]);
  const width = Math.min(STORY_COVER_MOBILE_WIDTH, source.width);
  // 縮圖的高度會四捨五入，差 1px 以內算同比例。
  return out.width === width && Math.abs(out.height - (source.height * width) / source.width) <= 1;
}

async function writeMobileCover(jpgPath: string): Promise<void> {
  const mobile = coverMobilePath(jpgPath);
  if (mobile) await writeWidthLimitedAvif(jpgPath, mobile, STORY_COVER_MOBILE_WIDTH);
}

export async function writeModernSiblings(jpgPath: string): Promise<void> {
  const input = readFileSync(jpgPath);
  const meta = await sharp(input).metadata();
  const { webp, avif } = jpgSiblingPaths(jpgPath);
  const quality = qualityFor(jpgPath);

  const webpBuf = await sharp(input)
    .webp({ quality: quality.webp, effort: 4 })
    .toBuffer();
  writeFileSync(webp, webpBuf);

  const avifBuf = await sharp(input)
    .avif({ quality: quality.avif, effort: 4 })
    .toBuffer();
  writeFileSync(avif, avifBuf);

  const jpgKb = Math.round(input.length / 1024);
  const webpKb = Math.round(webpBuf.length / 1024);
  const avifKb = Math.round(avifBuf.length / 1024);
  console.log(
    `✓ ${jpgPath.replace(/^.*\/public\//, "public/")} ${meta.width}×${meta.height} JPG ${jpgKb}KB → WebP ${webpKb}KB / AVIF ${avifKb}KB`,
  );
  await writeMobileCover(jpgPath);
}

/** 同尺寸覆寫 JPG 時，尺寸檢查會把舊的 WebP／AVIF 留著。--force 要重壓。 */
export function siblingNeedsRewrite(sizeOk: boolean, force: boolean): boolean {
  return force || !sizeOk;
}

/** 手機版 AVIF：寬度上限，高度跟來源比例。 */
export async function writeWidthLimitedAvif(
  jpgPath: string,
  outPath: string,
  maxWidth: number,
): Promise<void> {
  const meta = await sharp(jpgPath).metadata();
  const width = Math.min(maxWidth, meta.width ?? maxWidth);
  await sharp(jpgPath)
    .resize({ width, withoutEnlargement: true })
    .avif({ quality: LCP_AVIF_QUALITY, effort: 4 })
    .toFile(outPath);
  const out = await sharp(outPath).metadata();
  console.log(`✓ ${outPath.replace(/^.*\/public\//, "public/")} ${out.width}×${out.height} AVIF`);
}

function listStoryIllustrationJpgTargets(publicDir: string): string[] {
  const storiesDir = join(publicDir, "stories");
  if (!existsSync(storiesDir)) return [];
  const files: string[] = [];
  for (const slug of readdirSync(storiesDir)) {
    const dir = join(storiesDir, slug);
    if (!statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir)) {
      if (/^\d{2}\.jpe?g$/i.test(name)) files.push(join(dir, name));
    }
  }
  return files.sort();
}

/** 缺 WebP／AVIF／手機版（或尺寸不符）的每集封面 01.jpg 補上，回傳補了哪幾集。同步用：只碰白名單內的 public/stories/。 */
export async function ensureStoryCoverSiblings(publicDir: string): Promise<string[]> {
  const storiesDir = join(publicDir, "stories");
  if (!existsSync(storiesDir)) return [];
  const written: string[] = [];
  for (const slug of readdirSync(storiesDir).sort()) {
    const jpg = join(storiesDir, slug, "01.jpg");
    if (!existsSync(jpg) || (await verifyModernSiblings(jpg))) continue;
    // 只缺手機版就只補手機版，不重壓已經上線的原尺寸檔。
    if (await fullSizeSiblingsOk(jpg)) await writeMobileCover(jpg);
    else await writeModernSiblings(jpg);
    written.push(slug);
  }
  return written;
}

export function listLcpJpgTargets(publicDir: string): string[] {
  const landingDir = join(publicDir, "landing");
  const landing = existsSync(landingDir)
    ? readdirSync(landingDir)
        .filter((name) => /^segment-.*\.jpe?g$/i.test(name))
        .map((name) => join(landingDir, name))
    : [];

  const heroes = ["hero-home.jpg", "hero-home-v2.jpg"]
    .map((name) => join(publicDir, name))
    .filter((path) => existsSync(path));
  const feedbackHero = join(publicDir, "feedback", "hero.jpg");
  return [
    ...landing,
    ...heroes,
    ...(existsSync(feedbackHero) ? [feedbackHero] : []),
    ...listStoryIllustrationJpgTargets(publicDir),
  ].sort();
}

export async function verifyModernSiblings(jpgPath: string): Promise<boolean> {
  return (await fullSizeSiblingsOk(jpgPath)) && (await mobileCoverOk(jpgPath));
}

async function fullSizeSiblingsOk(jpgPath: string): Promise<boolean> {
  const { webp, avif } = jpgSiblingPaths(jpgPath);
  if (!existsSync(webp) || !existsSync(avif)) return false;
  const jpgMeta = await sharp(jpgPath).metadata();
  const webpMeta = await sharp(webp).metadata();
  const avifMeta = await sharp(avif).metadata();
  return (
    jpgMeta.width === webpMeta.width &&
    jpgMeta.width === avifMeta.width &&
    jpgMeta.height === webpMeta.height &&
    jpgMeta.height === avifMeta.height
  );
}
