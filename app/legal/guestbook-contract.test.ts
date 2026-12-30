import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGAL_POLICY_UPDATED_AT, LEGAL_POLICY_VERSION } from "@/lib/legal-policy";

describe("公開留言牆 legal 契約", () => {
  const legal = readFileSync(join(import.meta.dirname, "page.tsx"), "utf8");
  const disclaimer = readFileSync(join(process.cwd(), "DISCLAIMER.md"), "utf8");

  it("政策版本記的是補齊第三方服務與保存期限的這一版", () => {
    expect(LEGAL_POLICY_VERSION).toBe("2026-12-25");
    expect(LEGAL_POLICY_UPDATED_AT).toBe("2026-12-25");
    expect(LEGAL_POLICY_VERSION).not.toBe("2026-12-12");
    expect(disclaimer).toContain(`政策版本：${LEGAL_POLICY_VERSION}`);
  });

  it("有 #guestbook 專章，且許願仍寫明不直接公開", () => {
    expect(legal).toContain('id="guestbook"');
    expect(legal).toContain("公開留言牆");
    expect(legal).toMatch(/許願[\s\S]*不會[\s\S]*直接公開/);
    expect(legal).toContain("/feedback");
    expect(legal).toContain("信箱");
    expect(legal).toMatch(/不會[\s\S]*顯示在公開頁面/);
  });

  it("留言要家長勾選", () => {
    expect(legal).toContain("家長或監護人勾選確認");
    expect(legal).toContain('id="privacy"');
    expect(disclaimer).toContain("家長或監護人勾選確認");
  });

  // 官網 Production 已設 Sentry DSN（2026-12-12）。拿掉 DSN 前別刪這段揭露；要停用就兩邊一起改。
  it("隱私頁與 DISCLAIMER 揭露錯誤回報送到 Sentry、送什麼、不存 IP", () => {
    const privacy = legal.slice(legal.indexOf('id="privacy"'), legal.indexOf('id="providers"'));
    const providers = legal.slice(legal.indexOf('id="providers"'), legal.indexOf('id="children"'));
    expect(privacy).toContain("錯誤回報");
    expect(privacy).toContain("Sentry");
    expect(privacy).toContain("不含網址參數");
    expect(privacy).toContain("不儲存 IP 位址");
    expect(privacy).toContain("大略所在城市");
    expect(providers).toContain("Sentry");
    expect(disclaimer).toContain("錯誤回報");
    expect(disclaimer).toContain("Sentry");
    expect(disclaimer).toContain("大略所在城市");
  });

  it("隱私頁寫明本站使用 Google Analytics 統計流量", () => {
    const privacy = legal.slice(legal.indexOf('id="privacy"'), legal.indexOf('id="providers"'));
    expect(privacy).toContain("本站使用 Google Analytics 統計流量。");
  });
});
