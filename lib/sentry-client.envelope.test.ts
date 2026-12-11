// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { createClientSentryOptions } from "./sentry-client";

/**
 * 假收件端比對（O1，瀏覽器）：錯誤訊息、console、fetch 網址、換頁、tags、contexts、user、extra 都塞
 * 金絲雀字串，用正式的 `createClientSentryOptions` 在 jsdom 真的走一次 SDK，收件端拿到的整包資料裡
 * 一個都不能出現。獨立檔案：每個測試檔各自一個 worker，不會沿用別的測試 init 過的 client。
 */
describe("假收件端（瀏覽器）：送出去的資料沒有個人資料", () => {
  const CANARY_EMAIL = "canary.parent@example.com";
  const CANARY_QUERY = "canary-query-token";
  const CANARY_CONSOLE = "canary-console-line";
  const CANARY_CONTEXT = "canary-family-context";
  const CANARY_EXTRA = "canary-extra";
  const CANARY_NICKNAME = "canary-nickname";
  const RELEASE = "canary-release-browser";

  it("金絲雀一個都沒送出，診斷資訊照留；也沒有送 session", async () => {
    const sentry = await import("@sentry/browser");
    const envelopes: unknown[] = [];
    sentry.init({
      ...createClientSentryOptions(),
      dsn: "https://public@127.0.0.1/1",
      enabled: true,
      release: RELEASE,
      transport: () => ({
        send: async (envelope) => {
          envelopes.push(envelope);
          return { statusCode: 200 };
        },
        flush: async () => true,
      }),
    });

    console.warn(`${CANARY_CONSOLE} ${CANARY_EMAIL}`);
    sentry.addBreadcrumb({
      category: "fetch",
      data: {
        method: "GET",
        url: `https://carcarplayground.com/api/zone-wish?token=${CANARY_QUERY}`,
        nickname: CANARY_NICKNAME,
      },
    });
    sentry.addBreadcrumb({ category: "navigation", data: { from: "/", to: `/stories?q=${CANARY_QUERY}` } });
    sentry.setTag("route_hint", `/stories?q=${CANARY_QUERY}`);
    sentry.setContext("family", { child: CANARY_CONTEXT });
    sentry.setUser({ email: CANARY_EMAIL });
    sentry.setExtra("progress", CANARY_EXTRA);
    sentry.getCurrentScope().setTransactionName(`/u/${CANARY_EMAIL}?q=${CANARY_QUERY}`);
    sentry.captureException(
      new Error(`save failed for ${CANARY_EMAIL} at https://carcarplayground.com/play?t=${CANARY_QUERY}`),
    );
    await sentry.flush(2000);
    await sentry.getClient()?.close();

    const serialized = JSON.stringify(envelopes);
    // 用的是這個測試自己 init 的設定（release 只在這裡設）
    expect(serialized).toContain(RELEASE);
    for (const canary of [CANARY_EMAIL, CANARY_QUERY, CANARY_CONSOLE, CANARY_CONTEXT, CANARY_EXTRA, CANARY_NICKNAME]) {
      expect(serialized).not.toContain(canary);
    }
    expect(serialized).toContain("save failed for [email] at https://carcarplayground.com/play");
    expect(serialized).toContain("https://carcarplayground.com/api/zone-wish");
    expect(serialized).toContain("route_hint");
    expect(serialized).toContain('"transaction":"/u/[email]"');
    expect(serialized).not.toContain('"type":"session"');
  });
});
