/**
 * 把一集加進官網發行清單。不推 release、不部署。
 * 寫檔前先對「核准後的官網集數」跑內容檢查（和 SITE_EDITION=official verify:release-content 同一套）；
 * 有 blocker 就結束碼 2，清單、素材表、sw.js 都不寫。
 * 用法：npm run release:approve -- ep-38
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getCatalogStories } from "../data/content";
import {
  officialReleaseManifest,
  type OfficialReleaseManifest,
} from "../lib/official-release";
import { hashTree, type ReleaseAsset } from "./lib/official-release-files";
import {
  approvedQualityCheck,
  formatApprovalBlocked,
  formatApprovalCommitHint,
  formatApprovalPassed,
  releaseBlockerCount,
  tryCheckReleaseQuality,
} from "./lib/release-quality";
import { prepareSwRevocations } from "./lib/sw-revocations";

const ROOT = process.cwd();
const slug = process.argv.slice(2).find((arg) => !arg.startsWith("--"));

function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(join(ROOT, path), `${JSON.stringify(value, null, 2)}\n`);
}

/** 會影響內容檢查、但還沒提交的檔（清單本身除外）。 */
function uncommittedContentPaths(): string[] {
  const output = execFileSync("git", ["status", "--porcelain", "--", "data", "public/stories"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return output
    .split("\n")
    .map((line) => line.slice(3).trim())
    .filter(
      (path) =>
        path !== "" &&
        path !== "data/official-release.json" &&
        path !== "data/official-release-assets.json",
    );
}

function main(): void {
  if (!slug || !/^ep-\d+$/.test(slug)) {
    throw new Error("用法：npm run release:approve -- ep-38");
  }
  const catalog = getCatalogStories();
  if (!catalog.some((story) => story.slug === slug)) {
    throw new Error(`${slug} 不在故事目錄裡。`);
  }

  const manifest: OfficialReleaseManifest = structuredClone(officialReleaseManifest());
  if (manifest.id === "uninitialized") {
    throw new Error("請先建立發行清單。");
  }
  const reapproval = manifest.stories.includes(slug);
  if (!reapproval) manifest.stories.push(slug);
  manifest.stories.sort((left, right) => {
    const leftNumber = Number(left.slice(3));
    const rightNumber = Number(right.slice(3));
    return leftNumber - rightNumber;
  });
  const wasRevoked = manifest.revokedStorySlugs.includes(slug);
  manifest.revokedStorySlugs = manifest.revokedStorySlugs.filter((item) => item !== slug);

  // 檢查通過之前不寫任何檔（清單、素材表、sw.js）。
  const outcome = tryCheckReleaseQuality({ catalog, slugs: manifest.stories, targetSlug: slug }, ROOT);
  if (!outcome.ok) {
    console.error(
      `✗ 沒有核准 ${slug}：內容檢查沒跑完（${outcome.reason}）。發行清單、素材表、sw.js 都沒改。\n` +
        `  照原因修好再跑 npm run release:approve -- ${slug}；看不懂原因就把這段交給負責人。`,
    );
    process.exit(1);
  }
  if (releaseBlockerCount(outcome.result) > 0) {
    console.error(formatApprovalBlocked(outcome.result, { slug, reapproval }));
    process.exit(2);
  }
  const uncommitted = uncommittedContentPaths();

  manifest.sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: ROOT,
    encoding: "utf8",
  }).trim();
  manifest.approvedAt = today();
  manifest.humanApproved = true;
  manifest.qualityCheck = approvedQualityCheck(outcome.result, {
    slug,
    uncommitted: uncommitted.length > 0,
  });

  const assetsPath = join(ROOT, "data/official-release-assets.json");
  const assets = JSON.parse(readFileSync(assetsPath, "utf8")) as {
    sourceCommit: string;
    files: ReleaseAsset[];
  };
  const prefix = `public/stories/${slug}/`;
  assets.files = [
    ...assets.files.filter((file) => !file.path.startsWith(prefix)),
    ...hashTree(ROOT, `public/stories/${slug}`),
  ].sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }));
  assets.sourceCommit = manifest.sourceCommit;

  // 重新核准曾下架的集數時名單會變；只是核准新集時 sw.js 不會變。
  const writeSw = prepareSwRevocations(ROOT, manifest.revokedStorySlugs);
  writeJson("data/official-release.json", manifest);
  writeJson("data/official-release-assets.json", assets);
  writeSw();
  console.log(formatApprovalPassed(outcome.result));
  console.log(
    formatApprovalCommitHint({
      slug,
      written: [
        "data/official-release.json",
        "data/official-release-assets.json",
        // 重新核准曾下架的集，sw.js 的下架名單才會變。
        ...(wasRevoked ? ["public/sw.js"] : []),
      ],
      uncommitted,
    }),
  );
}

main();
