import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("單集頁 JSON-LD", () => {
  const src = readFileSync(join(import.meta.dirname, "page.tsx"), "utf8");

  it("不輸出頁面上看不到的 FAQPage，仍保留單集與麵包屑", () => {
    expect(src).not.toContain("faqPageJsonLd");
    expect(src).not.toContain("FAQPage");
    expect(src).toContain("podcastEpisodeJsonLd");
    expect(src).toContain("breadcrumbListJsonLd");
  });
});
