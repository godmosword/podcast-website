import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signFeedbackEmailLink } from "@/lib/feedback-moderation-token";
import type { FeedbackEmailModerationResult } from "@/lib/feedback-db";
import * as route from "./route";

const state = vi.hoisted(() => ({
  dbConfigured: true,
  result: null as unknown,
  error: null as Error | null,
  calls: [] as unknown[][],
  revalidate: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: state.revalidate }));

vi.mock("@/lib/feedback-db", () => ({
  isFeedbackDbConfigured: () => state.dbConfigured,
  moderateFeedbackByEmailLink: async (...args: unknown[]) => {
    state.calls.push(args);
    if (state.error) throw state.error;
    return state.result;
  },
}));

const nowSec = () => Math.floor(Date.now() / 1000);

function signedBody(
  patch: Record<string, unknown> = {},
  exp = nowSec() + 3600,
): Record<string, unknown> {
  return {
    id: "12",
    action: "published",
    exp,
    sig: signFeedbackEmailLink({ id: "12", action: "published", exp }),
    ...patch,
  };
}

function post(
  body: unknown,
  options: { origin?: string | null; contentType?: string | null; raw?: string } = {},
): Promise<Response> {
  const { origin = "http://localhost", contentType = "application/json" } = options;
  return route.POST(
    new Request("http://localhost/api/feedback/moderate", {
      method: "POST",
      headers: {
        host: "localhost",
        ...(origin ? { origin } : {}),
        ...(contentType ? { "Content-Type": contentType } : {}),
      },
      body: options.raw ?? JSON.stringify(body),
    }),
  );
}

async function expectFailure(res: Response, status: number, reason: string): Promise<void> {
  expect(res.status).toBe(status);
  await expect(res.json()).resolves.toMatchObject({ ok: false, reason });
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  expect(state.revalidate).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.stubEnv("FEEDBACK_MODERATION_SECRET", "test-secret-do-not-use");
  state.dbConfigured = true;
  state.error = null;
  state.calls.length = 0;
  state.revalidate.mockReset();
  state.result = {
    ok: true,
    outcome: "updated",
    previousStatus: "pending",
    status: "published",
  } satisfies FeedbackEmailModerationResult;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/feedback/moderate：擋在資料庫之前", () => {
  afterEach(() => {
    expect(state.calls).toHaveLength(0);
  });

  it("沒設密語 503", async () => {
    const body = signedBody();
    vi.stubEnv("FEEDBACK_MODERATION_SECRET", "");
    await expectFailure(await post(body), 503, "not_configured");
  });

  it("沒設資料庫 503", async () => {
    state.dbConfigured = false;
    await expectFailure(await post(signedBody()), 503, "db_unavailable");
  });

  it.each(["https://evil.example", "null", null])("跨站或沒有來源 403（%s）", async (origin) => {
    await expectFailure(await post(signedBody(), { origin }), 403, "cross_origin");
  });

  it.each(["text/plain", "application/x-www-form-urlencoded", "application/jsonp"])(
    "Content-Type 不是 JSON 400（%s）",
    async (contentType) => {
      await expectFailure(await post(signedBody(), { contentType }), 400, "unsupported_media_type");
    },
  );

  it("body 不是 JSON 400", async () => {
    await expectFailure(await post(null, { raw: "not json" }), 400, "invalid_json");
  });

  it.each([null, [], "text", {}, { id: "12" }])("缺參數 400（%j）", async (body) => {
    await expectFailure(await post(body), 400, "malformed");
  });

  it("expectedStatus 不是合法狀態 400", async () => {
    await expectFailure(await post(signedBody({ expectedStatus: "deleted" })), 400, "malformed");
  });

  it("改掉動作 401", async () => {
    await expectFailure(await post(signedBody({ action: "hidden" })), 401, "bad_signature");
  });

  it("過期 410", async () => {
    await expectFailure(await post(signedBody({}, nowSec() - 1)), 410, "expired");
  });
});

describe("POST /api/feedback/moderate：寫入", () => {
  it("成功 200，重新驗證公開牆，回應沒有留言內容", async () => {
    const res = await post(signedBody());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      outcome: "updated",
      id: "12",
      status: "published",
      previousStatus: "pending",
    });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(state.calls).toEqual([["12", "published", undefined]]);
    expect(state.revalidate).toHaveBeenCalledWith("/feedback");
  });

  it("exp 用數字字串、Content-Type 帶 charset 也收", async () => {
    const body = signedBody();
    const res = await post(
      { ...body, exp: String(body.exp) },
      { contentType: "application/json; charset=utf-8" },
    );
    expect(res.status).toBe(200);
  });

  it("把畫面上看到的狀態一起交給資料層比對", async () => {
    await post(signedBody({ expectedStatus: "pending" }));
    expect(state.calls).toEqual([["12", "published", "pending"]]);
  });

  it("已經是目標狀態 200 unchanged", async () => {
    state.result = {
      ok: true,
      outcome: "unchanged",
      previousStatus: "published",
      status: "published",
    };
    const res = await post(signedBody());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ outcome: "unchanged" });
  });

  it("重新驗證失敗不影響結果，但要留紀錄", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.revalidate.mockImplementation(() => {
      throw new Error("revalidate");
    });
    expect((await post(signedBody())).status).toBe(200);
    expect(log).toHaveBeenCalledOnce();
  });

  it("留言不存在 404", async () => {
    state.result = { ok: false, reason: "not_found" };
    await expectFailure(await post(signedBody()), 404, "not_found");
  });

  it("狀態衝突 409，帶目前狀態", async () => {
    state.result = { ok: false, reason: "invalid_transition", currentStatus: "hidden" };
    const res = await post(signedBody());
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      reason: "invalid_transition",
      currentStatus: "hidden",
    });
  });

  it("資料庫出錯 503，紀錄與回應都不帶錯誤內容", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.error = new Error("postgresql://user:pw@host/db failed");
    const res = await post(signedBody());
    await expectFailure(res, 503, "db_error");
    expect(JSON.stringify(log.mock.calls)).not.toContain("postgresql://");
  });
});

it("沒有匯出 GET：任何 GET 都不能改資料", () => {
  expect("GET" in route).toBe(false);
});
