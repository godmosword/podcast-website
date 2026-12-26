import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIR = join(process.cwd(), "app/fonts/brand");

type Manifest = Record<"huninn" | "gensen", { slices: string[]; missing: string; rare: number[] }>;

const manifest = JSON.parse(readFileSync(join(DIR, "slices.json"), "utf8")) as Manifest;
const css = readFileSync(join(DIR, "brand-fonts.css"), "utf8");
const fonts = Object.entries(manifest);
const LOAD_MANIFEST = "json.load(open(f.MANIFEST, encoding='utf-8'))";

/** 只跑純函式，不需要字型來源，也不改檔。 */
function python(expression: string): unknown {
  const code = `import json, subset_font as f; print(json.dumps(${expression}))`;
  return JSON.parse(execFileSync("python3", ["-B", "-c", code], { cwd: join(process.cwd(), "scripts"), encoding: "utf8" }));
}

describe("品牌字型分段（app/fonts/brand）", () => {
  it.each(fonts)("%s：一個字只在一段裡，每段不超過 100 字", (_id, { slices, missing }) => {
    const chars = [...slices.join("")];
    expect(new Set(chars).size).toBe(chars.length);
    expect(slices.every((slice) => slice.length > 0 && [...slice].length <= 100)).toBe(true);
    expect([...missing].filter((char) => chars.includes(char))).toEqual([]);
  });

  it("清單、字型檔、CSS 三邊對得上，沒有多的也沒有少的", () => {
    const expected = fonts.flatMap(([id, { slices }]) =>
      slices.map((_, index) => `${id}-${String(index).padStart(2, "0")}.woff2`),
    );
    expect(readdirSync(DIR).filter((file) => file.endsWith(".woff2")).sort()).toEqual([...expected].sort());
    expect([...css.matchAll(/url\("\.\/([^"]+)"\)/g)].map((match) => match[1])).toEqual(expected);
    expect(css).toBe(python(`f.render_css(${LOAD_MANIFEST})`));
  });

  it("背景預抓的清單：每個常用段一個字，最後一段（新字）一定在內", () => {
    expect(readFileSync(join(DIR, "common-chars.ts"), "utf8")).toBe(python(`f.render_common(${LOAD_MANIFEST})`));
    for (const [, { slices, rare }] of fonts) expect(rare).not.toContain(slices.length - 1);
  });

  it("新字只接在最後一段，滿了才開新段，前面的段不動", () => {
    expect(python("f.append_chars(['甲乙', '丙'], '丁戊己', 2)")).toEqual(["甲乙", "丙丁", "戊己"]);
    expect(python("f.append_chars(['甲乙'], '', 2)")).toEqual(["甲乙"]);
  });

  it("連續的碼位合併成區間", () => {
    expect(python("f.unicode_range('一丁七三🚗')")).toBe("U+4E00-4E01,U+4E03,U+4E09,U+1F697");
  });
});
