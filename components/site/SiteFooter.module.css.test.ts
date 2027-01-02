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

  it("左下角塗鴉在窄螢幕收起來，不壓到置中的版權文字", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)\s*\{\s*\.loopDoodle\s*\{\s*display:\s*none/,
    );
  });

  it("法律連結前的分隔點左右等距：抵銷自己的 8px 內距，右邊補足 16px", () => {
    expect(css).toMatch(/\.metaLegal::before\s*\{[^}]*margin:\s*0 16px 0 -8px/);
  });
});
