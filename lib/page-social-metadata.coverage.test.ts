import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const APP_DIR = join(process.cwd(), "app");

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(full);
    return entry.name === "page.tsx" ? [full] : [];
  });
}

/**
 * 找出每個 `openGraph:` 後面的物件字面值，回傳大括號裡的內容；值不是 `{` 開頭（例如呼叫函式）就回傳 null。
 * 只看這一塊裡有沒有 `images:`，註解或別處提到 images 不算。
 * 限制：透過變數或函式組出來再 spread 的 openGraph 看不到，所以新頁面請直接用 pageSocialMetadata。
 */
function openGraphBlocks(source: string): (string | null)[] {
  const blocks: (string | null)[] = [];
  const pattern = /\bopenGraph\s*:\s*/g;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    let index = match.index + match[0].length;
    if (source[index] !== "{") {
      blocks.push(null);
      continue;
    }
    let depth = 0;
    const start = index;
    for (; index < source.length; index += 1) {
      if (source[index] === "{") depth += 1;
      if (source[index] === "}") depth -= 1;
      if (depth === 0) break;
    }
    blocks.push(source.slice(start + 1, index));
  }
  return blocks;
}

/**
 * 子頁自己寫 openGraph 會整個蓋掉 layout 的預設，連分享圖一起不見（11-29 看板：14 頁貼到 LINE 沒有圖）。
 * 要嘛不寫 openGraph（沿用 layout），要嘛用 pageSocialMetadata，要嘛自己帶 images。
 */
describe("每一頁的分享預覽都有圖", () => {
  const pages = pageFiles(APP_DIR);

  it("只看 openGraph 那一塊：註解提到 images 不算，函式組出來的要改用 pageSocialMetadata", () => {
    expect(openGraphBlocks("// images\nopenGraph: { title: \"a\" }")).toEqual([' title: "a" ']);
    expect(openGraphBlocks("openGraph: { images: [{ url: \"/a.jpg\" }] }")).toEqual([' images: [{ url: "/a.jpg" }] ']);
    expect(openGraphBlocks("openGraph: buildOg()")).toEqual([null]);
    expect(openGraphBlocks("...pageSocialMetadata({ title })")).toEqual([]);
  });

  it("找得到頁面", () => {
    expect(pages.length).toBeGreaterThan(20);
  });

  it("自己寫 openGraph 的頁面都有分享圖", () => {
    const missing = pages
      .filter((file) => {
        const blocks = openGraphBlocks(readFileSync(file, "utf8"));
        return blocks.some((block) => block === null || !/\bimages\s*:/.test(block));
      })
      .map((file) => relative(process.cwd(), file));
    expect(missing).toEqual([]);
  });
});
