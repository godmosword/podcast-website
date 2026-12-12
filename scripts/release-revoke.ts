/**
 * 從官網發行清單拿下一集，並記入 Service Worker 只刪該集快取的名單。
 * 下架後會重跑內容檢查並記進 qualityCheck，但檢查不過或出錯都不擋下架。
 * 用法：npm run release:revoke -- ep-38
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  officialReleaseManifest,
  type OfficialReleaseManifest,
  type QualityCheck,
} from "../lib/official-release";
import type { ReleaseAsset } from "./lib/official-release-files";
import { prepareSwRevocations } from "./lib/sw-revocations";

const ROOT = process.cwd();
const slug = process.argv.slice(2).find((arg) => !arg.startsWith("--"));

function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(join(ROOT, path), `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * 檢查出錯也只記 not-run，下架照常寫檔。檢查模組與故事目錄都用動態 import：
 * 目錄資料或檢查程式本身壞掉時，下架也不能被擋在載入階段。
 */
async function remainingQuality(
  revoked: string,
  slugs: readonly string[],
): Promise<{ record: QualityCheck; message: string }> {
  try {
    const quality = await import("./lib/release-quality");
    const { getCatalogStories } = await import("../data/content");
    const outcome = quality.tryCheckReleaseQuality(
      { catalog: getCatalogStories(), slugs, targetSlug: null },
      ROOT,
    );
    return {
      record: quality.revokedQualityCheck(outcome, { slug: revoked }),
      message: quality.formatRevokeQuality(outcome, revoked),
    };
  } catch (error) {
    // 檢查模組本身載入失敗：清洗函式也在那個模組裡，清單只寫錯誤名稱，原文只印在終端機。
    const kind = error instanceof Error && /^[A-Za-z]+$/.test(error.name) ? error.name : "Error";
    const reason = (error instanceof Error ? error.message : String(error)).split("\n")[0] ?? kind;
    return {
      record: {
        status: "not-run",
        command: "SITE_EDITION=official npm run verify:release-content",
        note: `下架 ${revoked} 後檢查沒跑完（${kind}）。${revoked} 照樣從清單拿下。`,
      },
      message: `另外：內容檢查沒跑完（${reason}）。${revoked} 照樣從清單拿下了，qualityCheck 記成 not-run（沒檢查）。`,
    };
  }
}

async function main(): Promise<void> {
  if (!slug || !/^ep-\d+$/.test(slug)) {
    throw new Error("用法：npm run release:revoke -- ep-38");
  }

  const manifest: OfficialReleaseManifest = structuredClone(officialReleaseManifest());
  if (!manifest.stories.includes(slug)) {
    throw new Error(`${slug} 不在發行清單裡。`);
  }
  manifest.stories = manifest.stories.filter((item) => item !== slug);
  if (!manifest.revokedStorySlugs.includes(slug)) manifest.revokedStorySlugs.push(slug);
  manifest.sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: ROOT,
    encoding: "utf8",
  }).trim();
  manifest.approvedAt = today();
  manifest.humanApproved = true;
  const quality = await remainingQuality(slug, manifest.stories);
  manifest.qualityCheck = quality.record;

  const assetsPath = join(ROOT, "data/official-release-assets.json");
  const assets = JSON.parse(readFileSync(assetsPath, "utf8")) as {
    sourceCommit: string;
    files: ReleaseAsset[];
  };
  const prefix = `public/stories/${slug}/`;
  assets.files = assets.files.filter((file) => !file.path.startsWith(prefix));
  assets.sourceCommit = manifest.sourceCommit;

  const writeSw = prepareSwRevocations(ROOT, manifest.revokedStorySlugs);
  writeJson("data/official-release.json", manifest);
  writeJson("data/official-release-assets.json", assets);
  writeSw();
  console.log(
    `${slug} 已從發行清單拿下，官網還看得到這集：提交、合併進 main，再由負責人把 release 快轉到那個 commit，` +
      "官網下次 build 才會刪素材並換上新的 sw.js（回訪者的瀏覽器重裝後只清該集快取）。",
  );
  console.log(quality.message);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
