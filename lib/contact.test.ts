import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONTACT_EMAIL,
  contactHref,
  feedbackHref,
  feedbackMailtoHref,
  isContactExternal,
  wishMailto,
} from "./contact";

describe("contactHref", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("未設表單 URL 時回傳 mailto", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_FORM_URL", "");
    expect(contactHref()).toBe(`mailto:${CONTACT_EMAIL}`);
  });

  it("有表單 URL 時優先使用並 trim", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_FORM_URL", "  https://forms.example.com/contact  ");
    expect(contactHref()).toBe("https://forms.example.com/contact");
  });
});

describe("feedbackHref", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("固定回站內 /feedback，不被 FEEDBACK_FORM_URL 覆寫", () => {
    vi.stubEnv("NEXT_PUBLIC_FEEDBACK_FORM_URL", "https://forms.example.com/feedback");
    expect(feedbackHref()).toBe("/feedback");
  });

  it("未設外連表單時仍是 /feedback（頁面即目的地）", () => {
    vi.stubEnv("NEXT_PUBLIC_FEEDBACK_FORM_URL", "");
    expect(feedbackHref()).toBe("/feedback");
  });

  it("與 contactHref 各自獨立", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_FORM_URL", "https://forms.example.com/contact");
    expect(contactHref()).toBe("https://forms.example.com/contact");
    expect(feedbackHref()).toBe("/feedback");
  });
});

describe("feedbackMailtoHref", () => {
  it("給表單降級用，帶主旨", () => {
    expect(feedbackMailtoHref()).toBe(
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("留言給車車遊樂園")}`,
    );
  });

  it("有草稿時帶入暱稱與正文，不寫信箱", () => {
    const href = feedbackMailtoHref({
      nickname: "小車",
      message: "想聽挖土機",
    });
    expect(href).toContain(`subject=${encodeURIComponent("留言給車車遊樂園")}`);
    expect(href).toContain(`body=${encodeURIComponent("暱稱：小車\n\n想聽挖土機")}`);
    expect(href).not.toMatch(/body=.*%40|body=.*@/);
  });
});

describe("isContactExternal", () => {
  it("http(s) 為外連，mailto 與站內路徑不是", () => {
    expect(isContactExternal("https://forms.example.com")).toBe(true);
    expect(isContactExternal("http://forms.example.com")).toBe(true);
    expect(isContactExternal(`mailto:${CONTACT_EMAIL}`)).toBe(false);
    expect(isContactExternal("/feedback")).toBe(false);
  });
});

describe("wishMailto", () => {
  it("主旨寫許願和島名，不寫「通知我」（只是開寄信，沒有登記通知）", () => {
    const href = wishMailto("恐龍島");
    expect(href.startsWith(`mailto:${CONTACT_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(href.split("subject=")[1]!)).toBe("許願｜恐龍島");
  });
});
