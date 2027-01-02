// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createServerSentryOptions } from "./sentry-options";

/**
 * 假收件端比對（O1，伺服器端）：用正式的 `createServerSentryOptions` 真的走一次 Node SDK 的送出流程，
 * 金絲雀字串一個都不能出現在收件端拿到的資料裡。正式站用 `@sentry/nextjs`，它包的就是 `@sentry/node`。
 */
describe("假收件端（伺服器）：送出去的資料沒有個人資料", () => {
  const CANARY_EMAIL = "canary.server@example.com";
  const CANARY_QUERY = "canary-server-query";
  const CANARY_CONSOLE = "canary-server-console";
  const CANARY_CONTEXT = "canary-server-context";
  const CANARY_EXTRA = "canary-server-extra";
  // 金絲雀要放在這裡，離 captureException 超過 5 行：堆疊會帶前後 5 行原始碼（frameContextLines），
  // 寫在旁邊的字面值會被當成「送出去了」。
  const CANARY_IP = "203.0.113.9";

  it("金絲雀一個都沒送出，診斷資訊照留", async () => {
    const sentry = await import("@sentry/node");
    const envelopes: unknown[] = [];
    sentry.init({
      ...createServerSentryOptions(),
      dsn: "https://public@127.0.0.1/1",
      enabled: true,
      // 有 release 才會送 session（Vercel、CI 都會自動帶上）；沒設的話這條測試看不到 session 外洩。
      release: "o1-canary-release",
      tracesSampleRate: 0,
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
      category: "http",
      data: { method: "GET", url: `https://feeds.example.com/rss?token=${CANARY_QUERY}` },
    });
    sentry.setTag("route_hint", `/story/ep-1?from=${CANARY_QUERY}`);
    sentry.setContext("family", { child: CANARY_CONTEXT });
    sentry.setUser({ email: CANARY_EMAIL, ip_address: CANARY_IP });
    sentry.setExtra("progress", CANARY_EXTRA);
    sentry.getCurrentScope().setTransactionName(`/u/${CANARY_EMAIL}?q=${CANARY_QUERY}`);
    sentry.captureException(
      new Error(`zone wish insert failed for ${CANARY_EMAIL} on /api/zone-wish?nickname=${CANARY_QUERY}`),
    );
    await sentry.flush(2000);
    await sentry.close();

    const serialized = JSON.stringify(envelopes);
    expect(envelopes.length).toBeGreaterThan(0);
    for (const canary of [CANARY_EMAIL, CANARY_QUERY, CANARY_CONSOLE, CANARY_CONTEXT, CANARY_EXTRA, CANARY_IP]) {
      expect(serialized).not.toContain(canary);
    }
    expect(serialized).toContain("zone wish insert failed for [email] on /api/zone-wish");
    expect(serialized).toContain("https://feeds.example.com/rss");
    expect(serialized).toContain("route_hint");
    expect(serialized).toContain('"transaction":"/u/[email]"');
    // 用的是自己設的 release，不是剛好偵測到 CI 的版本號；而且整個不送 session（裡面會帶 did 與 IP）。
    expect(serialized).toContain('"release":"o1-canary-release"');
    expect(serialized).not.toContain('{"type":"session"}');
  });
});
