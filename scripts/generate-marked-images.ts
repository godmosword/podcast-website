#!/usr/bin/env tsx
/**
 * 產生帶「© 車車遊樂園」署名的展示圖（掛在 prebuild 與 predev）。
 *
 *   npm run generate:marked
 *
 * 快取放在 .next/cache：Vercel 會保留這個目錄，CI 用 actions/cache 還原。
 * 在別的目錄 build 時（verify:official-build）用 MARKED_IMAGE_CACHE_DIR 指到同一份。
 */
import { join } from "node:path";
import { ensureMarkedImages } from "./lib/marked-images";

const root = process.cwd();

ensureMarkedImages({
  publicDir: join(root, "public"),
  cacheDir: process.env.MARKED_IMAGE_CACHE_DIR || join(root, ".next/cache/marked-images"),
}).then(
  ({ total, rendered }) => console.log(`✓ 帶署名的展示圖 ${total} 組，這次重做 ${rendered} 組`),
  (error: unknown) => {
    console.error(`✗ 展示圖產生失敗：${error instanceof Error ? error.message : error}`);
    process.exit(1);
  },
);
