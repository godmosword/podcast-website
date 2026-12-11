import { describe, expect, it } from "vitest";
import type { Breadcrumb } from "@sentry/core";
import {
  ALLOWED_SENTRY_CONTEXTS,
  redactContexts,
  redactDeep,
  redactText,
  MAX_REDACT_LENGTH,
  REDACTED_EMAIL,
  sanitizeSentryBreadcrumb,
  TRUNCATED_MARK,
  stripQuery,
} from "./sentry-redact";

describe("redactText", () => {
  it("拿掉完整網址的參數與片段，保留網域與路徑", () => {
    expect(redactText("Failed to fetch https://carcarplayground.com/api/zone-wish?nickname=小明#top")).toBe(
      "Failed to fetch https://carcarplayground.com/api/zone-wish",
    );
  });

  it("站內路徑的參數也拿掉", () => {
    expect(redactText("GET /stories?tag=秘密 500")).toBe("GET /stories 500");
  });

  it("Email 換成 [email]", () => {
    expect(redactText("duplicate key parent.name+tag@example.com.tw")).toBe(`duplicate key ${REDACTED_EMAIL}`);
  });

  it("不是網址的 # 不動（React 錯誤代號）", () => {
    expect(redactText("Minified React error #418; visit https://react.dev/errors/418?args[]=hi")).toBe(
      "Minified React error #418; visit https://react.dev/errors/418",
    );
  });

  it("很長的輸入也很快（沒有災難性回溯）", () => {
    const long = `${"a/".repeat(50_000)}?${"b".repeat(50_000)} ${"x.".repeat(50_000)}@`;
    const started = performance.now();
    redactText(long);
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("上限內也沒有平方時間：一長串沒有 @ 的 Email 樣字", () => {
    const nearLimit = "x.".repeat(MAX_REDACT_LENGTH / 2 - 1) + "@";
    const started = performance.now();
    redactText(nearLimit);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it("太長的先截在空白處，不留半個 Email", () => {
    const text = `${"word ".repeat(MAX_REDACT_LENGTH / 5)}parent@example.com`;
    const cleaned = redactText(text);
    expect(cleaned.endsWith(TRUNCATED_MARK)).toBe(true);
    expect(cleaned).not.toContain("parent");
    expect(cleaned.length).toBeLessThanOrEqual(MAX_REDACT_LENGTH + TRUNCATED_MARK.length);
  });

  it("沒有可清的就原樣回傳", () => {
    expect(redactText("Cannot read properties of undefined (reading 'x')")).toBe(
      "Cannot read properties of undefined (reading 'x')",
    );
  });
});

describe("stripQuery", () => {
  it("截掉第一個 ? 或 # 之後", () => {
    expect(stripQuery("/play?x=1#a")).toBe("/play");
    expect(stripQuery("/play#a?x")).toBe("/play");
    expect(stripQuery("/play")).toBe("/play");
  });
});

describe("redactDeep", () => {
  it("物件與陣列裡的字串都清，數字與布林不動", () => {
    expect(redactDeep({ a: ["x@y.io", 1], b: { c: "/p?q=1", d: true } })).toEqual({
      a: [REDACTED_EMAIL, 1],
      b: { c: "/p", d: true },
    });
  });
});

describe("redactContexts", () => {
  it("只留診斷用的幾類，其他整類不送", () => {
    const contexts = redactContexts({
      os: { name: "iOS" },
      trace: { trace_id: "abc" },
      response: { status_code: 500, headers: { "set-cookie": "sid=1" } },
      family: { child: "小明" },
    });
    expect(Object.keys(contexts ?? {}).sort()).toEqual(["os", "trace"]);
  });

  it("留下來的字串也清", () => {
    expect(redactContexts({ nextjs: { request_path: "/story/ep-1?from=line" } })).toEqual({
      nextjs: { request_path: "/story/ep-1" },
    });
  });

  it("名單是固定的那幾類", () => {
    expect([...ALLOWED_SENTRY_CONTEXTS].sort()).toEqual([
      "app",
      "browser",
      "cloud_resource",
      "culture",
      "device",
      "nextjs",
      "os",
      "react",
      "runtime",
      "trace",
    ]);
  });

  it("沒有 contexts 就是 undefined", () => {
    expect(redactContexts(undefined)).toBeUndefined();
  });
});

describe("sanitizeSentryBreadcrumb", () => {
  it("console 整類不送", () => {
    expect(sanitizeSentryBreadcrumb({ category: "console", message: "parent@example.com" })).toBeNull();
  });

  it("fetch／xhr 的網址去參數", () => {
    const crumb: Breadcrumb = {
      category: "fetch",
      data: { method: "POST", url: "https://carcarplayground.com/api/zone-wish?nickname=小明", status_code: 200 },
    };
    expect(sanitizeSentryBreadcrumb(crumb)?.data).toEqual({
      method: "POST",
      url: "https://carcarplayground.com/api/zone-wish",
      status_code: 200,
    });
  });

  it("換頁的 from／to 去參數", () => {
    const crumb: Breadcrumb = { category: "navigation", data: { from: "/stories?tag=a", to: "/story/ep-1#t=30" } };
    expect(sanitizeSentryBreadcrumb(crumb)?.data).toEqual({ from: "/stories", to: "/story/ep-1" });
  });

  it("點擊留下選擇器，訊息裡的 Email 清掉", () => {
    const crumb: Breadcrumb = { category: "ui.click", message: "button[aria-label=\"寄給 a@b.co\"]" };
    expect(sanitizeSentryBreadcrumb(crumb)).toEqual({
      category: "ui.click",
      message: `button[aria-label="寄給 ${REDACTED_EMAIL}"]`,
    });
  });

  it("data 只留方法、網址、狀態與大小；其他鍵（例如暱稱）不送", () => {
    const crumb: Breadcrumb = {
      category: "fetch",
      data: { method: "POST", url: "/api/zone-wish", status_code: 201, response_body_size: 12, nickname: "小明" },
    };
    expect(sanitizeSentryBreadcrumb(crumb)?.data).toEqual({
      method: "POST",
      url: "/api/zone-wish",
      status_code: 201,
      response_body_size: 12,
    });
  });

  it("不改傳進來的那份", () => {
    const crumb: Breadcrumb = { category: "fetch", data: { url: "/api?x=1" } };
    sanitizeSentryBreadcrumb(crumb);
    expect(crumb.data?.url).toBe("/api?x=1");
  });
});
