import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildFeedbackEmailLinkSigningInput,
  buildFeedbackEmailLinkUrl,
  FEEDBACK_EMAIL_LINK_TTL_SEC,
  isFeedbackEmailLinkConfigured,
  signFeedbackEmailLink,
  verifyFeedbackEmailLink,
} from "./feedback-moderation-token";
import {
  FEEDBACK_MOD_COOKIE,
  hasModerationSession,
  moderationSessionToken,
} from "./studio-feedback-auth";

const SECRET = "test-secret-do-not-use";
const NOW = 1_797_861_600;
const EXP = NOW + 604_800;

/**
 * 測試向量：用寄信排程的參考腳本與 openssl 各自獨立算出，不是從本檔的實作抄來的。
 * 這兩個值變了，代表已寄出的信和排程產生的連結都會失效。
 */
const VECTOR = {
  published: "hQWY8mhk2b-JY4qo-_AXef-8ARdIGdDy5Csxfhz9ZEQ",
  hidden: "LEPCz1C9KYJGn80sttpmfgD_yBQpgh520A-KCq_ZTJk",
} as const;

function validInput() {
  return { id: "12", action: "published", exp: String(EXP), sig: VECTOR.published };
}

beforeEach(() => {
  vi.stubEnv("FEEDBACK_MODERATION_SECRET", SECRET);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("signFeedbackEmailLink", () => {
  it("簽章內容格式固定", () => {
    expect(buildFeedbackEmailLinkSigningInput({ id: "12", action: "published", exp: EXP })).toBe(
      "v1.12.published.1798466400",
    );
  });

  it.each(["published", "hidden"] as const)("%s 等於獨立算出的測試向量", (action) => {
    expect(signFeedbackEmailLink({ id: "12", action, exp: EXP })).toBe(VECTOR[action]);
  });

  it("密語前後空白不影響簽章（和後台一致）", () => {
    vi.stubEnv("FEEDBACK_MODERATION_SECRET", `  ${SECRET}\n`);
    expect(signFeedbackEmailLink({ id: "12", action: "published", exp: EXP })).toBe(
      VECTOR.published,
    );
  });

  it("沒設密語就丟錯，不會用空金鑰簽", () => {
    vi.stubEnv("FEEDBACK_MODERATION_SECRET", " ");
    expect(isFeedbackEmailLinkConfigured()).toBe(false);
    expect(() => signFeedbackEmailLink({ id: "12", action: "published", exp: EXP })).toThrow();
  });
});

describe("verifyFeedbackEmailLink", () => {
  it("正確的連結通過", () => {
    expect(verifyFeedbackEmailLink(validInput(), NOW)).toEqual({
      ok: true,
      payload: { id: "12", action: "published", exp: EXP },
    });
  });

  it("沒設密語回 not_configured", () => {
    vi.stubEnv("FEEDBACK_MODERATION_SECRET", "");
    expect(verifyFeedbackEmailLink(validInput(), NOW)).toEqual({
      ok: false,
      reason: "not_configured",
    });
  });

  it.each([
    ["id", { id: "13" }],
    ["action", { action: "hidden" }],
    ["exp", { exp: String(EXP - 1) }],
    ["sig", { sig: VECTOR.hidden }],
  ])("改掉 %s 就驗簽失敗", (_name, patch) => {
    expect(verifyFeedbackEmailLink({ ...validInput(), ...patch }, NOW)).toEqual({
      ok: false,
      reason: "bad_signature",
    });
  });

  it.each([
    ["id 非數字", { id: "1;DROP" }],
    ["id 太長", { id: "1".repeat(20) }],
    ["id 補零", { id: "012" }],
    ["id 缺少", { id: undefined }],
    ["action 不在白名單", { action: "pending" }],
    ["action 是物件原型鍵", { action: "constructor" }],
    ["exp 非數字", { exp: "abc" }],
    ["exp 補零", { exp: `0${EXP}` }],
    ["exp 小數", { exp: `${EXP}.5` }],
    ["sig 太短", { sig: VECTOR.published.slice(0, -1) }],
    ["sig 太長", { sig: `${VECTOR.published}A` }],
    ["sig 含非法字元", { sig: `${VECTOR.published.slice(0, -1)}=` }],
    ["sig 尾端換行", { sig: `${VECTOR.published}\n` }],
    ["參數重複變成陣列", { id: ["12", "13"] }],
    ["sig 是陣列", { sig: [VECTOR.published] }],
  ])("%s 回 malformed，不丟例外", (_name, patch) => {
    expect(verifyFeedbackEmailLink({ ...validInput(), ...patch }, NOW)).toEqual({
      ok: false,
      reason: "malformed",
    });
  });

  it("到期當下就失效", () => {
    expect(verifyFeedbackEmailLink(validInput(), EXP - 1).ok).toBe(true);
    expect(verifyFeedbackEmailLink(validInput(), EXP)).toEqual({ ok: false, reason: "expired" });
  });

  it("過期又偽造的連結只說簽章錯，不透露過期", () => {
    expect(verifyFeedbackEmailLink({ ...validInput(), sig: VECTOR.hidden }, EXP + 1)).toEqual({
      ok: false,
      reason: "bad_signature",
    });
  });

  it("效期超過 7 天加 10 分鐘誤差，簽章正確也不收", () => {
    const signed = (exp: number) => ({
      id: "12",
      action: "published",
      exp: String(exp),
      sig: signFeedbackEmailLink({ id: "12", action: "published", exp }),
    });
    const limit = NOW + FEEDBACK_EMAIL_LINK_TTL_SEC + 600;
    expect(verifyFeedbackEmailLink(signed(limit), NOW).ok).toBe(true);
    expect(verifyFeedbackEmailLink(signed(limit + 1), NOW)).toEqual({
      ok: false,
      reason: "malformed",
    });
  });
});

describe("和後台登入分開", () => {
  it("Email 簽章不能當後台 cookie，後台 token 也不能當簽章", () => {
    const request = new Request("http://localhost/api/studio/feedback", {
      headers: { cookie: `${FEEDBACK_MOD_COOKIE}=${VECTOR.published}` },
    });
    expect(hasModerationSession(request)).toBe(false);
    expect(
      verifyFeedbackEmailLink({ ...validInput(), sig: moderationSessionToken() }, NOW).ok,
    ).toBe(false);
    expect(
      verifyFeedbackEmailLink({ ...validInput(), sig: moderationSessionToken().slice(0, 43) }, NOW)
        .ok,
    ).toBe(false);
  });
});

describe("buildFeedbackEmailLinkUrl", () => {
  it("產生的網址可以通過驗證，效期 7 天", () => {
    const url = new URL(
      buildFeedbackEmailLinkUrl("https://carcarplayground.com", {
        id: "12",
        action: "hidden",
        nowSec: NOW,
      }),
    );
    expect(url.origin + url.pathname).toBe("https://carcarplayground.com/feedback/moderate");
    expect(url.searchParams.get("exp")).toBe(String(NOW + 604_800));
    expect(url.searchParams.get("sig")).toBe(VECTOR.hidden);
    expect(verifyFeedbackEmailLink(Object.fromEntries(url.searchParams), NOW).ok).toBe(true);
  });
});
