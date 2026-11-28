/**
 * 宇宙地圖零生圖費後製（ART-04）。來源固定為 git HEAD 的原檔，
 * 所以在這批結果 commit 之前重跑會得到同一張圖。
 * commit 之後不要再跑：會把已修過的圖再修一次。
 *
 *   npm run retouch:universe-map-art
 *
 * - 海面：壓低浪花高光，不改平鋪尺寸，PNG 與 WebP 一起寫。
 * - 森林島：在透明底緣補短柔接地影（#6b5a48），不動錨點。
 * - 海洋島／恐龍島：清掉跟透明邊相連的近白與洋紅毛邊，以及漂在透明區的小白點。
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import sharp from "sharp";
import { floodBorderBackground } from "./lib/roamer-alpha";
import { isMagentaFringe } from "./lib/zone-fringe";
import { ROOT } from "./lib/transcribe-core";

const SHADOW = [0x6b, 0x5a, 0x48] as const;

function gitBlob(repoPath: string): Buffer {
  return execFileSync("git", ["show", `HEAD:${repoPath}`], {
    cwd: ROOT,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function isNearWhite(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 236 && max - min <= 18;
}

function softenHighlights(
  data: Buffer,
  channels: number,
  target: readonly [number, number, number],
): number {
  let touched = 0;
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (luma < 214) continue;
    const t = Math.min(1, (luma - 214) / 41);
    const pull = 0.8 * t;
    data[i] = Math.round(r + (target[0] - r) * pull);
    data[i + 1] = Math.round(g + (target[1] - g) * pull);
    data[i + 2] = Math.round(b + (target[2] - b) * pull);
    touched++;
  }
  return touched;
}

async function writeSea(name: string, night: boolean): Promise<void> {
  const repoPath = `public/adventures/map/${name}`;
  const abs = join(ROOT, repoPath);
  const source = gitBlob(repoPath);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  const touched = softenHighlights(
    data,
    channels,
    night ? [120, 150, 176] : [186, 214, 224],
  );
  await sharp(data, { raw: { width: info.width, height: info.height, channels } })
    .removeAlpha()
    .png()
    .toFile(abs);
  await sharp(abs).webp({ quality: 82 }).toFile(abs.replace(/\.png$/, ".webp"));
  console.log(`✓ ${name}：壓低高光 ${touched} px`);
}

async function addForestShadow(name: string): Promise<void> {
  const repoPath = `public/adventures/zones/${name}`;
  const abs = join(ROOT, repoPath);
  const source = gitBlob(repoPath);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const c = info.channels;
  let minX = w;
  let maxX = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * c + 3]! <= 40) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  const bottom = new Int16Array(w).fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * w + x) * c + 3]! > 40) bottom[x] = y;
    }
  }
  const reach = Math.max(8, Math.round(h * 0.16));
  const alpha = Buffer.alloc(w * h);
  for (let x = minX; x <= maxX; x++) {
    const base = bottom[x] ?? -1;
    if (base < 0) continue;
    for (let dy = 1; dy <= reach; dy++) {
      const y = base + dy;
      if (y >= h) break;
      const t = 1 - dy / (reach + 1);
      alpha[y * w + x] = Math.round(160 * t * t);
    }
  }
  const blurred = await sharp(alpha, { raw: { width: w, height: h, channels: 1 } })
    .blur(Math.max(1, Math.round((maxX - minX) * 0.012)))
    .extractChannel(0)
    .raw()
    .toBuffer();
  const out = Buffer.from(data);
  let painted = 0;
  for (let i = 0; i < w * h; i++) {
    const sa = blurred[i] ?? 0;
    if (sa < 4) continue;
    const o = i * c;
    if ((out[o + 3] ?? 0) > 40) continue;
    out[o] = SHADOW[0];
    out[o + 1] = SHADOW[1];
    out[o + 2] = SHADOW[2];
    out[o + 3] = Math.min(110, Math.round(sa * 0.65));
    painted++;
  }
  if (painted < 20) {
    throw new Error(`${name} 接地影幾乎沒畫上（${painted} px），不要覆蓋`);
  }
  await sharp(out, { raw: { width: w, height: h, channels: c } }).png().toFile(abs);
  await sharp(abs).webp({ quality: 82 }).toFile(abs.replace(/\.png$/, ".webp"));
  console.log(`✓ ${name}：補上短柔接地影 ${painted} px`);
}

function clearFloatingSpecks(data: Buffer, w: number, h: number, c: number): number {
  const n = w * h;
  const candidate = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const o = p * c;
    if (data[o + 3]! < 30) continue;
    if (isNearWhite(data[o]!, data[o + 1]!, data[o + 2]!)) candidate[p] = 1;
  }
  const seen = new Uint8Array(n);
  let cleared = 0;
  const maxSize = Math.max(80, Math.round(w * h * 0.0015));
  for (let start = 0; start < n; start++) {
    if (!candidate[start] || seen[start]) continue;
    const stack = [start];
    const comp: number[] = [];
    seen[start] = 1;
    let touchesColor = false;
    while (stack.length > 0) {
      const p = stack.pop()!;
      comp.push(p);
      const x = p % w;
      const y = (p / w) | 0;
      for (const [nx, ny] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ] as const) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        const o = q * c;
        const opaqueColor = data[o + 3]! > 40 && !isNearWhite(data[o]!, data[o + 1]!, data[o + 2]!);
        if (opaqueColor) touchesColor = true;
        if (!candidate[q] || seen[q]) continue;
        seen[q] = 1;
        stack.push(q);
      }
    }
    if (touchesColor || comp.length > maxSize) continue;
    for (const p of comp) {
      data[p * c + 3] = 0;
      cleared++;
    }
  }
  return cleared;
}

async function cleanFringe(name: string): Promise<void> {
  const repoPath = `public/adventures/zones/${name}`;
  const abs = join(ROOT, repoPath);
  const source = gitBlob(repoPath);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const c = info.channels;
  const fringe = (r: number, g: number, b: number) => isNearWhite(r, g, b) || isMagentaFringe(r, g, b);
  const { removed } = floodBorderBackground(data, w, h, c, fringe);
  let flooded = 0;
  for (let p = 0; p < w * h; p++) {
    if (removed[p] && data[p * c + 3]! > 0) {
      data[p * c + 3] = 0;
      flooded++;
    }
  }
  const specks = clearFloatingSpecks(data, w, h, c);
  await sharp(data, { raw: { width: w, height: h, channels: c } }).png().toFile(abs);
  await sharp(abs).webp({ quality: 82 }).toFile(abs.replace(/\.png$/, ".webp"));
  console.log(`✓ ${name}：邊界毛邊 ${flooded} px、漂浮白點 ${specks} px`);
}

async function main(): Promise<void> {
  await writeSea("sea.png", false);
  await writeSea("sea-night.png", true);
  for (const name of ["forest.png", "forest@2x.png", "forest@3x.png"]) {
    await addForestShadow(name);
  }
  for (const id of ["ocean", "dino"]) {
    for (const name of [`${id}.png`, `${id}@2x.png`, `${id}@3x.png`]) {
      await cleanFringe(name);
    }
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
