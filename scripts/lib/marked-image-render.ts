/**
 * 把署名畫到圖上並壓縮。這個檔的內容是快取鍵的一部分：改這裡，全部展示圖都會重做；
 * 位置與輸出規格放在 marked-images.ts，改那邊只會重做受影響的圖。
 */
import sharp from "sharp";

/** brand-watermark.svg 的 viewBox。 */
const WATERMARK_ASPECT = 6099 / 1050;
const WATERMARK_WIDTH = 0.12;
const AVIF_EFFORT = 3;

/** 署名右下角離圖片右緣、下緣多遠（占圖片寬、高的比例）。 */
export type Inset = { right: number; bottom: number };
/** squareCrop：畫面上會裁成正方形，署名要落在裁切後看得到的範圍。 */
export type Placement = { inset: Inset; squareCrop: boolean };
export type Output = { suffix: string; format: "jpg" | "webp" | "avif"; quality: number; width?: number };

export function watermarkBox(
  size: { width: number; height: number },
  { inset, squareCrop }: Placement,
): { left: number; top: number; width: number; height: number } {
  const side = Math.min(size.width, size.height);
  const visible = squareCrop ? { width: side, height: side } : size;
  const width = Math.round(visible.width * WATERMARK_WIDTH);
  const height = Math.round(width / WATERMARK_ASPECT);
  const right = (size.width + visible.width) / 2 - visible.width * inset.right;
  const bottom = (size.height + visible.height) / 2 - visible.height * inset.bottom;
  return { left: Math.round(right - width), top: Math.round(bottom - height), width, height };
}

/** 暖白或深咖啡取反差大的；反差夠就淡一點，不夠就深一點，都在 25%–35% 之間。 */
export function watermarkTone(background: number): { color: string; opacity: number } {
  const dark = { color: "#3a2410", contrast: background - 41 };
  const light = { color: "#fff8ed", contrast: 249 - background };
  const { color, contrast } = dark.contrast > light.contrast ? dark : light;
  return { color, opacity: Math.round(Math.min(0.35, Math.max(0.25, 45 / contrast)) * 100) / 100 };
}

export async function drawWatermark(input: Buffer, placement: Placement, svg: string) {
  const { width, height } = await sharp(input).metadata();
  const box = watermarkBox({ width, height }, placement);
  const patch = await sharp(input).extract(box).greyscale().raw().toBuffer();
  const { color, opacity } = watermarkTone(patch.reduce((sum, value) => sum + value, 0) / patch.length);
  const mark = svg
    .replace("<svg ", `<svg width="${box.width}" height="${box.height}" `)
    .replace('fill="currentColor"', `fill="${color}" opacity="${opacity}"`);
  return sharp(input)
    .composite([{ input: Buffer.from(mark), left: box.left, top: box.top }])
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

export async function encode(raw: Awaited<ReturnType<typeof drawWatermark>>, output: Output): Promise<Buffer> {
  const image = sharp(raw.data, { raw: raw.info });
  if (output.width) image.resize({ width: output.width, withoutEnlargement: true });
  if (output.format === "jpg") return image.jpeg({ quality: output.quality, mozjpeg: true }).toBuffer();
  if (output.format === "webp") return image.webp({ quality: output.quality }).toBuffer();
  return image.avif({ quality: output.quality, effort: AVIF_EFFORT }).toBuffer();
}
