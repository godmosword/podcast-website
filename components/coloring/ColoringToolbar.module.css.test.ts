import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("ColoringToolbar.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "ColoringToolbar.module.css"), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];

  it("工具鈕的字只給讀屏念，畫面上只有圖示（露出來會擠出 48px 的鈕）", () => {
    const hidden = rules.filter(([, selector]) => selector.includes("[data-sr]"));
    expect(hidden.map(([, selector]) => selector.trim())).toEqual([".toolBtn [data-sr]"]);
    expect(hidden[0][2]).toMatch(/position:\s*absolute/);
    expect(hidden[0][2]).toMatch(/width:\s*1px/);
    expect(hidden[0][2]).toMatch(/clip-path:\s*inset\(50%\)/);
    expect(hidden[0][2]).not.toMatch(/display:\s*none|visibility:\s*hidden/);
  });
});
