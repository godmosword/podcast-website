import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** 頁尾次要連結跟兒童可點標準同一套：48px，相鄰至少 8px。 */
describe("SiteFooter.module.css touch targets", () => {
  const css = readFileSync(
    join(import.meta.dirname, "SiteFooter.module.css"),
    "utf8",
  );

  it("頁尾 meta 連結 min-height 48px、橫向也至少 48px", () => {
    expect(css).toMatch(/\.metaLink\s*\{[\s\S]*?min-height:\s*48px/);
    expect(css).toMatch(/\.metaLink\s*\{[\s\S]*?min-width:\s*48px/);
  });

  it("meta 列間距 8px，窄螢幕換行後仍留 8px", () => {
    expect(css).toMatch(/\.metaStrip\s*\{[\s\S]*?gap:\s*8px/);
    expect(css).toMatch(/row-gap:\s*8px/);
  });
});
