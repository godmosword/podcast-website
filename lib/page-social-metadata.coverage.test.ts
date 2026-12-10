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
 * 子頁自己寫 openGraph 會整個蓋掉 layout 的預設，連分享圖一起不見（11-29 看板：14 頁貼到 LINE 沒有圖）。
 * 要嘛不寫 openGraph（沿用 layout），要嘛用 pageSocialMetadata，要嘛自己帶 images。
 */
describe("每一頁的分享預覽都有圖", () => {
  const pages = pageFiles(APP_DIR);

  it("找得到頁面", () => {
    expect(pages.length).toBeGreaterThan(20);
  });

  it("自己寫 openGraph 的頁面都有分享圖", () => {
    const missing = pages
      .filter((file) => {
        const source = readFileSync(file, "utf8");
        return /\bopenGraph:/.test(source) && !/\bimages\b/.test(source);
      })
      .map((file) => relative(process.cwd(), file));
    expect(missing).toEqual([]);
  });
});
