import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** 手機版要跟桌機同內容，按鈕不低於全站最低觸控 44px。 */
describe("各地景點頁手機版樣式", () => {
  const css = readFileSync(join(import.meta.dirname, "page.module.css"), "utf8");
  const mobile = css.slice(css.indexOf("@media (max-width: 560px)"));
  const rule = (name: string) =>
    mobile.match(new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

  it("返回連結與地圖按鈕至少 44px 高", () => {
    expect(rule("backLink")).toMatch(/min-height:\s*44px/);
    // 地圖按鈕沿用桌機的 min-height: 44px，手機不再縮小
    expect(css).toMatch(/\.mapAction\s*\{[^}]*min-height:\s*44px/);
    expect(rule("mapAction")).not.toMatch(/min-height/);
  });

  it("行政區與類型數不在手機隱藏", () => {
    expect(rule("aggregateSummary")).not.toMatch(/display:\s*none/);
  });
});
