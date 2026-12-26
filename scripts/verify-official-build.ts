/**
 * 在暫時目錄跑一次官網版 build，確認英文版的輸出和發行開關一致、頁面用到的展示圖都有產出。
 *
 *   npm run verify:official-build
 *
 * `build:official` 會依發行清單刪檔，所以不在 repo 本體跑：把工作目錄（含還沒提交的檔）
 * 複製到暫時目錄再 build，結束後刪掉。node_modules 用硬連結，不重裝也不佔空間。
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EN_OFFICIAL_ENABLED } from "../data/en/release";
import { CANONICAL_SITE_URL } from "../lib/site-url";
import { missingMarkedImages } from "./lib/marked-images";
import { officialEnglishProblems } from "./lib/official-english-check";

const root = process.cwd();

function copyWorkingTree(target: string): void {
  const files = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter((file) => file && existsSync(join(root, file)));
  const list = join(target, ".files");
  writeFileSync(list, files.join("\0"));
  // prebuild 會改寫部分檔案，這裡必須是真的複製，不能用硬連結。
  execFileSync("bash", [
    "-c",
    'set -o pipefail; tar -C "$1" --null -T "$2" -cf - | tar -C "$3" -xf -',
    "copy",
    root,
    list,
    target,
  ]);
  rmSync(list);
}

/** build 不會改 node_modules，用硬連結就好；檔案系統不支援時才整份複製。 */
function linkNodeModules(target: string): void {
  const from = join(root, "node_modules");
  const to = join(target, "node_modules");
  if (spawnSync("cp", ["-al", from, to]).status === 0) return;
  rmSync(to, { recursive: true, force: true });
  execFileSync("cp", ["-a", from, to]);
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function* prerenderedPages(dir: string): Generator<readonly [string, string]> {
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" });
  for (const file of files) {
    if (/\.(?:html|rsc|body)$/.test(file)) yield [file, readFileSync(join(dir, file), "utf8")];
  }
}

function build(workspace: string): boolean {
  const result = spawnSync("npm", ["run", "build:official"], {
    cwd: workspace,
    stdio: "inherit",
    env: {
      ...process.env,
      SITE_EDITION: "official",
      NEXT_PUBLIC_SITE_URL: CANONICAL_SITE_URL,
      OFFICIAL_BUILD_LOCAL: "1",
      MARKED_IMAGE_CACHE_DIR: join(root, ".next/cache/marked-images"),
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  return result.status === 0;
}

const workspace = mkdtempSync(join(tmpdir(), "official-build-"));
let problems: string[];
try {
  copyWorkingTree(workspace);
  linkNodeModules(workspace);
  if (!build(workspace)) {
    problems = ["官網版 build 失敗，見上方輸出"];
  } else {
    const output = join(workspace, ".next");
    const pages = [...prerenderedPages(join(output, "server/app"))];
    problems = officialEnglishProblems(
      {
        routes: Object.values(
          readJson<Record<string, string>>(join(output, "app-path-routes-manifest.json")),
        ),
        redirects: readJson<{ redirects: { source: string; destination: string; statusCode?: number }[] }>(
          join(output, "routes-manifest.json"),
        ).redirects,
        pages,
      },
      EN_OFFICIAL_ENABLED,
    ).concat(missingMarkedImages(pages, join(workspace, "public")));
  }
} finally {
  rmSync(workspace, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(`官網版檢查沒過：\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
  process.exit(1);
}
console.log(`官網版 build 完成；英文版開關：${EN_OFFICIAL_ENABLED ? "打開" : "關閉"}，產物一致；展示圖齊全。`);
