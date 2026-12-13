import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("法律頁給家長看的文字", () => {
  const legal = readFileSync(join(import.meta.dirname, "page.tsx"), "utf8");

  it("不露出儲存庫路徑、檔名或內部流程", () => {
    const leaked = [
      "SOURCES.md",
      "contact.html",
      "app/fonts",
      "public/games",
      "public/brand",
      "THIRD_PARTY_NOTICES",
      "DISCLAIMER.md",
      "暫存目錄",
      "審圖",
      "ageRange",
      "localStorage",
      "/studio",
      "robots.txt",
      "llms.txt",
      "/feed.xml",
      "OFL-",
    ];
    for (const token of leaked) {
      expect(legal, token).not.toContain(token);
    }
    expect(legal).not.toContain("<code>");
  });

  it("仍保留授權、隱私與人工看過插圖的意思", () => {
    expect(legal).toContain("MIT");
    expect(legal).toContain("不在");
    expect(legal).toContain("SIL Open Font License 1.1");
    expect(legal).toContain("Sentry");
    expect(legal).toContain("不儲存 IP 位址");
    expect(legal).toContain("同意留痕");
    expect(legal).toContain("目前尚未寄發新集上線通知或電子報");
    expect(legal).toContain("先由人看過");
    expect(legal).toContain("訓練用的資料集");
  });
});
