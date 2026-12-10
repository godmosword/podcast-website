import { describe, expect, it } from "vitest";
import type { ErrorEvent, StreamedSpanJSON } from "@sentry/core";
import {
  createServerSentryOptions,
  withoutProcessSession,
  sanitizeSentryEvent,
  sanitizeSentrySpan,
  SENTRY_DATA_COLLECTION,
  sentryEnvironment,
} from "./sentry-options";
import { REDACTED_EMAIL, sanitizeSentryBreadcrumb } from "./sentry-redact";

function asErrorEvent(event: object): ErrorEvent {
  return event as unknown as ErrorEvent;
}

describe("sanitizeSentryEvent", () => {
  it("strips query, headers, body, cookies and user before send", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      request: {
        url: "https://chechecar.tw/play?token=abc",
        headers: { authorization: "Bearer x" },
        data: { email: "a@b.c" },
        query_string: "token=abc",
        cookies: { sid: "1" },
      },
      user: { ip_address: "1.2.3.4" },
      extra: { family: "secret" },
    }));
    expect(sanitized.request?.url).toBe("https://chechecar.tw/play");
    expect(sanitized.request?.headers).toBeUndefined();
    expect(sanitized.request?.data).toBeUndefined();
    expect(sanitized.request?.query_string).toBeUndefined();
    expect(sanitized.request?.cookies).toBeUndefined();
    expect(sanitized.user).toBeUndefined();
    expect(sanitized.extra).toBeUndefined();
  });

  it("redacts unparseable request URLs", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      request: { url: "not a url" },
    }));
    expect(sanitized.request?.url).toBe("(redacted)");
  });

  it("錯誤訊息、log 訊息與 transaction 去網址參數與 Email", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      message: "send to a@b.co failed",
      logentry: { message: "GET /api/x?token=1 by %s", params: ["c@d.io", 3] },
      transaction: "/u/kid.parent@example.com?from=line",
      exception: { values: [{ type: "Error", value: "fetch https://x.io/a?k=1 failed" }, { type: "Error" }] },
    }));
    expect(sanitized.message).toBe(`send to ${REDACTED_EMAIL} failed`);
    expect(sanitized.logentry).toEqual({ message: "GET /api/x by %s", params: [REDACTED_EMAIL, 3] });
    expect(sanitized.transaction).toBe(`/u/${REDACTED_EMAIL}`);
    expect(sanitized.exception?.values).toEqual([
      { type: "Error", value: "fetch https://x.io/a failed" },
      { type: "Error" },
    ]);
  });

  it("tags 的字串值清理，contexts 只留診斷用的幾類", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      tags: { boundary: "route", hint: "/p?x=1", count: 2 },
      contexts: { os: { name: "iOS" }, family: { child: "小明" } },
    }));
    expect(sanitized.tags).toEqual({ boundary: "route", hint: "/p", count: 2 });
    expect(sanitized.contexts).toEqual({ os: { name: "iOS" } });
  });

  it("事件上已有的 breadcrumbs 也過同一道：console 拿掉、網址去參數", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      breadcrumbs: [
        { category: "console", message: "a@b.co" },
        { category: "fetch", data: { url: "/api?x=1" } },
      ],
    }));
    expect(sanitized.breadcrumbs).toEqual([{ category: "fetch", data: { url: "/api" } }]);
  });

  it("request 只留網址與方法：Node 的 env（REMOTE_ADDR）等其他欄位不送", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      request: {
        url: "https://x.io/a?k=1",
        method: "POST",
        env: { REMOTE_ADDR: "203.0.113.9" },
        headers: { cookie: "sid=1" },
      },
    }));
    expect(sanitized.request).toEqual({ url: "https://x.io/a", method: "POST" });
  });

  it("例外的 mechanism.data 清理，堆疊不送區域變數、檔案網址去參數", () => {
    const sanitized = sanitizeSentryEvent(asErrorEvent({
      exception: {
        values: [
          {
            type: "Error",
            value: "boom",
            mechanism: { type: "onunhandledrejection", handled: false, data: { reason: "x@y.io at /p?q=1" } },
            stacktrace: {
              frames: [
                {
                  filename: "https://carcarplayground.com/_next/static/chunks/a.js?dpl=abc",
                  abs_path: "https://carcarplayground.com/_next/static/chunks/a.js?dpl=abc",
                  function: "save",
                  lineno: 1,
                  vars: { email: "x@y.io" },
                },
              ],
            },
          },
        ],
      },
    }));
    const value = sanitized.exception?.values?.[0];
    expect(value?.mechanism).toEqual({
      type: "onunhandledrejection",
      handled: false,
      data: { reason: `${REDACTED_EMAIL} at /p` },
    });
    expect(JSON.parse(JSON.stringify(value?.stacktrace?.frames))).toEqual([
      {
        filename: "https://carcarplayground.com/_next/static/chunks/a.js",
        abs_path: "https://carcarplayground.com/_next/static/chunks/a.js",
        function: "save",
        lineno: 1,
      },
    ]);
  });

  it("回傳新物件，不改 SDK 傳進來的那份", () => {
    const event = asErrorEvent({
      request: { url: "https://x.io/a?k=1" },
      user: { id: "1" },
      tags: { hint: "/p?x=1" },
    });
    const before = structuredClone(event);
    const sanitized = sanitizeSentryEvent(event);
    expect(sanitized).not.toBe(event);
    expect(event).toEqual(before);
  });
});

describe("SENTRY_DATA_COLLECTION", () => {
  // Sentry 11 拿掉 sendDefaultPii，不設 dataCollection 就預設全收。
  it("不收使用者、cookie、標頭、內文、網址參數與區域變數", () => {
    expect(SENTRY_DATA_COLLECTION).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    });
  });

  it("除了程式碼前後文，每一類都關掉", () => {
    const { frameContextLines, ...collected } = SENTRY_DATA_COLLECTION;
    expect(frameContextLines).toBeGreaterThan(0);
    expect(JSON.stringify(collected)).not.toContain("true");
  });
});

describe("sanitizeSentrySpan", () => {
  const span: StreamedSpanJSON = {
    trace_id: "t",
    span_id: "s",
    name: "GET /api/x?email=a@b.c",
    start_timestamp: 1,
    status: "ok",
    is_segment: true,
    attributes: {
      // Next 自己的 OpenTelemetry span 會帶，dataCollection 管不到。
      "http.target": "/api/x?email=a@b.c",
      "url.full": "https://carcarplayground.com/story/ep-1?token=abc#frag",
      "url.query": "token=abc",
      "url.fragment": "frag",
      "http.method": "GET",
      "http.status_code": 200,
      "next.span_name": "GET /api/x?email=a@b.c",
    },
  };

  it("名稱與網址類屬性去掉 ? 與 # 之後，其餘照舊", () => {
    expect(sanitizeSentrySpan(span)).toEqual({
      ...span,
      name: "GET /api/x",
      attributes: {
        "http.target": "/api/x",
        "url.full": "https://carcarplayground.com/story/ep-1",
        "http.method": "GET",
        "http.status_code": 200,
        "next.span_name": "GET /api/x",
      },
    });
  });

  it("字串陣列逐項清理，數字陣列照舊", () => {
    const cleaned = sanitizeSentrySpan({
      ...span,
      attributes: { "http.links": ["/a?email=a@b.c", "/b#x"], "x.sizes": [1, 2] },
    });
    expect(cleaned.attributes).toEqual({ "http.links": ["/a", "/b"], "x.sizes": [1, 2] });
  });

  it("巢狀屬性與 span links 的屬性也清", () => {
    const cleaned = sanitizeSentrySpan({
      ...span,
      attributes: { "x.nested": { url: "/a?q=1", who: "a@b.co" } },
      links: [{ context: { traceId: "t", spanId: "s" }, attributes: { "url.full": "/b?x=1", "url.query": "x=1" } }],
    } as unknown as StreamedSpanJSON);
    expect(cleaned.attributes).toEqual({ "x.nested": { url: "/a", who: REDACTED_EMAIL } });
    expect(cleaned.links?.[0]?.attributes).toEqual({ "url.full": "/b" });
  });

  it("名稱與屬性裡的 Email 也換掉", () => {
    const cleaned = sanitizeSentrySpan({
      ...span,
      name: "POST /api/subscribe a@b.co",
      attributes: { "x.note": "sent to c@d.io" },
    });
    expect(cleaned.name).toBe(`POST /api/subscribe ${REDACTED_EMAIL}`);
    expect(cleaned.attributes).toEqual({ "x.note": `sent to ${REDACTED_EMAIL}` });
  });

  it("不改到傳進來的 span", () => {
    const before = structuredClone(span);
    sanitizeSentrySpan(span);
    expect(span).toEqual(before);
  });
});

describe("createServerSentryOptions", () => {
  it("node 與 edge 共用：帶 dataCollection、清理函式，沒有 DSN 就不啟用", () => {
    const dsn = process.env.SENTRY_DSN;
    delete process.env.SENTRY_DSN;
    expect(createServerSentryOptions()).toMatchObject({
      enabled: false,
      tracesSampleRate: 0.1,
      dataCollection: SENTRY_DATA_COLLECTION,
      beforeSend: sanitizeSentryEvent,
      beforeSendSpan: sanitizeSentrySpan,
      beforeBreadcrumb: sanitizeSentryBreadcrumb,
      tracePropagationTargets: [],
      integrations: withoutProcessSession,
    });
    process.env.SENTRY_DSN = "https://public@127.0.0.1/1";
    expect(createServerSentryOptions().enabled).toBe(true);
    if (dsn === undefined) {
      delete process.env.SENTRY_DSN;
    } else {
      process.env.SENTRY_DSN = dsn;
    }
  });
});

describe("withoutProcessSession", () => {
  it("拿掉 ProcessSession（session 會帶使用者的 did 與 IP），其他整合照留", () => {
    const defaults = [{ name: "Http" }, { name: "ProcessSession" }, { name: "Console" }];
    expect(withoutProcessSession(defaults).map((i) => i.name)).toEqual(["Http", "Console"]);
    expect(defaults).toHaveLength(3);
  });
});

describe("sentryEnvironment", () => {
  it("prefers SENTRY_ENVIRONMENT then VERCEL_ENV then NODE_ENV", () => {
    const sentry = process.env.SENTRY_ENVIRONMENT;
    const vercel = process.env.VERCEL_ENV;
    const node = process.env.NODE_ENV;
    delete process.env.SENTRY_ENVIRONMENT;
    delete process.env.VERCEL_ENV;
    expect(sentryEnvironment()).toBe(node || "development");
    process.env.VERCEL_ENV = "preview";
    expect(sentryEnvironment()).toBe("preview");
    process.env.SENTRY_ENVIRONMENT = "staging";
    expect(sentryEnvironment()).toBe("staging");
    if (sentry === undefined) {
      delete process.env.SENTRY_ENVIRONMENT;
    } else {
      process.env.SENTRY_ENVIRONMENT = sentry;
    }
    if (vercel === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = vercel;
    }
  });
});
