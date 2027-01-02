#!/usr/bin/env tsx
// 驗證 serverless function trace 體積不超標（Vercel 上限 250MB 未壓縮）。
// 背景：a3bdca7／2026-07 feed.xml 因動態 public 路徑被 NFT 打包超標。
// 搭配 verify:no-public-fs（源碼紅線）雙閘。
//
//   npm run build && npm run verify:function-size

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

/** 低於 Vercel 250MB 上限的保守門檻；正常 function 約 1–4MB。 */
const LIMIT_MB = 200;
/** public/ 一旦進 trace 幾乎必為依賴汙染；故事素材可能超過部署上限。 */
const PUBLIC_LIMIT_MB = 20;
/** feed.xml 曾兩次踩雷，單獨再卡一層（正常應遠低於此）。 */
const FEED_LIMIT_MB = 10;
/**
 * 單集分享圖逐集讀封面（lib/story/story-og.tsx），trace 只准帶各集的
 * `public/stories/ep-N/01.jpg`；多出別的 public 檔代表讀檔路徑又被 NFT
 * 當成動態目錄，即使總量還沒超標也要擋下。
 */
const STORY_OG_ROUTE = "story/[slug]/opengraph-image/";
const STORY_OG_PUBLIC_ALLOWED = /(^|\/)public\/stories\/ep-\d+\/01\.jpg$/;

const APP_DIR = ".next/server/app";
let traceFiles: string[] = [];
try {
  traceFiles = readdirSync(APP_DIR, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".nft.json"))
    .map((f) => join(APP_DIR, f));
} catch {
  // APP_DIR 不存在 → 下方以空清單報錯
}

if (traceFiles.length === 0) {
  console.error("verify:function-size 找不到 .nft.json——請先 npm run build");
  process.exit(1);
}

type Row = {
  route: string;
  totalMb: number;
  publicMb: number;
  strayPublic: string[];
};
const rows: Row[] = [];

for (const trace of traceFiles) {
  const base = dirname(trace);
  const route = trace.split("/app/")[1] ?? trace;
  const isStoryOg = route.startsWith(STORY_OG_ROUTE);
  const strayPublic: string[] = [];
  let total = 0;
  let pub = 0;
  const { files } = JSON.parse(readFileSync(trace, "utf-8")) as {
    files: string[];
  };
  for (const rel of files) {
    let size = 0;
    try {
      size = statSync(join(base, rel)).size;
    } catch {
      continue; // 連結目標不存在時略過（與 Vercel 打包行為一致）
    }
    total += size;
    if (!rel.includes("/public/")) continue;
    pub += size;
    if (isStoryOg && !STORY_OG_PUBLIC_ALLOWED.test(rel)) strayPublic.push(rel);
  }
  rows.push({
    route,
    totalMb: total / 1_048_576,
    publicMb: pub / 1_048_576,
    strayPublic,
  });
}

rows.sort((a, b) => b.totalMb - a.totalMb);

if (!rows.some((r) => r.route.startsWith(STORY_OG_ROUTE))) {
  console.error(
    `verify:function-size 找不到單集分享圖的 trace（${STORY_OG_ROUTE}）——路由改名時請一併更新本檢查`,
  );
  process.exit(1);
}

const offenders = rows.filter((r) => {
  if (r.totalMb > LIMIT_MB || r.publicMb > PUBLIC_LIMIT_MB) return true;
  if (r.strayPublic.length > 0) return true;
  if (r.route.includes("feed.xml") && r.totalMb > FEED_LIMIT_MB) return true;
  return false;
});

const fmt = (r: Row) =>
  `${r.totalMb.toFixed(1)}MB（public ${r.publicMb.toFixed(1)}MB）${r.route}`;

if (offenders.length > 0) {
  console.error(
    `❌ ${offenders.length} 個 function trace 超標或帶了不該帶的 public 檔（上限 ${LIMIT_MB}MB／public ${PUBLIC_LIMIT_MB}MB／feed.xml ${FEED_LIMIT_MB}MB；單集分享圖只准各集 01.jpg）：`,
  );
  for (const r of offenders) {
    console.error(`  ${fmt(r)}`);
    for (const f of r.strayPublic.slice(0, 5)) {
      console.error(`    不該帶的 public 檔：${f}`);
    }
    if (r.strayPublic.length > 5) {
      console.error(`    …另有 ${r.strayPublic.length - 5} 個`);
    }
  }
  console.error(
    "\n常見原因：某個被 route 依賴的模組含 fs 動態路徑（如 join(process.cwd(), \"public\", …)），",
  );
  console.error(
    "Next tracing 會保守打包整個目錄。修法：建置時預計算進 data/；源碼紅線見 verify:no-public-fs。",
  );
  process.exit(1);
}

console.log(
  `✅ ${rows.length} 個 function trace 全部低於 ${LIMIT_MB}MB（最大：${fmt(rows[0])}）`,
);
