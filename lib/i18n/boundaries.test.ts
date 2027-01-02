import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SOURCE_DIRS = ["app", "components", "data", "hooks", "lib", "scripts"];

function sourceFiles(dir: string): string[] {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(ts|tsx|mts)$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => relative(ROOT, join(abs, file)).replaceAll("\\", "/"));
}

const files = SOURCE_DIRS.flatMap(sourceFiles).map((file) => ({
  file,
  source: readFileSync(join(ROOT, file), "utf8"),
}));

/** 不含 `import type`：型別在編譯後不存在，不會把檔案帶進前端。 */
function importsOf(source: string): string[] {
  const runtime = source.replace(/(?:import|export)\s+type\s[^;]*?from\s*["'][^"']+["']/g, "");
  return [...runtime.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((match) => match[1]!);
}

/** 相對路徑與 `@/` 都換成從專案根目錄算起，兩種寫法才會一起被抓到。 */
function resolved(file: string, specifier: string): string {
  if (specifier.startsWith("@/")) return specifier.slice(2);
  if (specifier.startsWith(".")) return normalize(join(dirname(file), specifier)).replaceAll("\\", "/");
  return specifier;
}

function importers(pattern: RegExp): string[] {
  return files
    .filter(({ file, source }) =>
      importsOf(source).some((specifier) => pattern.test(resolved(file, specifier))),
    )
    .map(({ file }) => file);
}

const sourceByFile = new Map(files.map(({ file, source }) => [file, source]));

/** 會進前端打包的檔案：標了 "use client" 的，加上它們一路引用到的。 */
function reachableFromClient(): Set<string> {
  const queue = files
    .filter(({ source }) => /^\s*["']use client["']/.test(source))
    .map(({ file }) => file);
  const seen = new Set(queue);
  for (const file of queue) {
    for (const specifier of importsOf(sourceByFile.get(file)!)) {
      const base = resolved(file, specifier);
      const target = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(
        (candidate) => sourceByFile.has(candidate),
      );
      if (target && !seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
  return seen;
}

describe("英文版的引用邊界", () => {
  it("掃得到檔案，也認得 import", () => {
    expect(files.length).toBeGreaterThan(200);
    expect(importers(/^lib\/i18n\/LocaleProvider$/).length).toBeGreaterThan(5);
  });

  it("app/en 以外不得引用 app/en：官網關閉時整個資料夾會被刪掉，build 會壞", () => {
    expect(importers(/^app\/en(?:\/|$)/).filter((file) => !file.startsWith("app/en/"))).toEqual([]);
  });

  it("Client 元件一路往下引用，都碰不到完整英文字典或英文稿，否則中文頁也會下載", () => {
    const clientModules = reachableFromClient();
    // 沒有寫 "use client" 的共用元件，也會跟著引用它的 Client 元件一起打包。
    expect(clientModules.has("components/story/StoryCard.tsx")).toBe(true);
    const heavy = /^lib\/i18n\/(?:en|en-i18n|en-stories|source-hash)\.ts$|^data\/en\/(?:stories|catalog|site|characters)\.ts$/;
    expect([...clientModules].filter((file) => heavy.test(file))).toEqual([]);
  });

  it("命令列腳本不引用 server-only 的英文稿，也不讓發行開關帶進它", () => {
    expect(importers(/^data\/en\/(?:stories|catalog|site|characters)$/).filter((file) => file.startsWith("scripts/"))).toEqual([]);
    expect(importsOf(readFileSync(join(ROOT, "data/en/release.ts"), "utf8"))).not.toContain("server-only");
  });
});
