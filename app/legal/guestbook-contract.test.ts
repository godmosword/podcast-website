import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGAL_POLICY_UPDATED_AT, LEGAL_POLICY_VERSION } from "@/lib/legal-policy";

describe("公開留言牆 legal 契約", () => {
  const legal = readFileSync(join(import.meta.dirname, "page.tsx"), "utf8");
  const disclaimer = readFileSync(join(process.cwd(), "DISCLAIMER.md"), "utf8");

  it("政策版本記的是留言須家長勾選的這一版", () => {
    expect(LEGAL_POLICY_VERSION).toBe("2026-12-10");
    expect(LEGAL_POLICY_UPDATED_AT).toBe("2026-12-10");
    expect(LEGAL_POLICY_VERSION).not.toBe("2026-09-10");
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

  it("留言要家長勾選，隱私頁不寫成有在收集錯誤回報", () => {
    expect(legal).toContain("家長或監護人勾選確認");
    expect(legal).toContain('id="privacy"');
    expect(disclaimer).toContain("家長或監護人勾選確認");
    expect(legal).not.toContain("Sentry");
    expect(legal).not.toContain("錯誤回報");
    expect(disclaimer).not.toContain("Sentry");
    expect(disclaimer).not.toContain("錯誤回報");
  });
});
