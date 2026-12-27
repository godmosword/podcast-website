import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FEEDBACK_MODERATION_VIEW_COLUMNS,
  FEEDBACK_PUBLIC_COLUMNS,
  insertFeedbackMessage,
  isFeedbackDbConfigured,
  moderateFeedbackByEmailLink,
  selectFeedbackForEmailModeration,
  selectPublishedFeedbackRows,
  toPublicDto,
  type FeedbackPublicRow,
} from "./feedback-db";

type SqlCall = { text: string; values: unknown[] };

const state = vi.hoisted(() => ({
  calls: [] as { text: string; values: unknown[] }[],
  rows: [] as unknown[],
  /** 依序回給每次查詢；用完才退回 rows。 */
  queue: [] as unknown[][],
}));

// 以假的 tagged template 取代 neon，用來檢查實際送出的 SQL 與參數。
vi.mock("@neondatabase/serverless", () => ({
  neon:
    () =>
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      state.calls.push({ text: strings.join(" ? "), values });
      return Promise.resolve(state.queue.shift() ?? state.rows);
    },
}));

function lastCall(): SqlCall {
  const call = state.calls.at(-1);
  if (!call) throw new Error("沒有 SQL 呼叫");
  return call;
}

beforeEach(() => {
  state.calls.length = 0;
  state.rows = [];
  state.queue = [];
  vi.stubEnv("DATABASE_URL", "postgresql://user:pw@localhost/db");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isFeedbackDbConfigured", () => {
  it("有 DATABASE_URL 才算可用", () => {
    expect(isFeedbackDbConfigured()).toBe(true);
    vi.stubEnv("DATABASE_URL", "   ");
    expect(isFeedbackDbConfigured()).toBe(false);
    vi.stubEnv("DATABASE_URL", "");
    expect(isFeedbackDbConfigured()).toBe(false);
  });
});

describe("toPublicDto", () => {
  it("只輸出公開白名單四欄位", () => {
    const dto = toPublicDto({
      id: 7,
      nickname: "馬米",
      message: "你好",
      created_at: "2026-09-05T02:00:00.000Z",
    });

    expect(Object.keys(dto).sort()).toEqual(["createdAt", "id", "message", "nickname"]);
    expect(dto).toEqual({
      id: 7,
      nickname: "馬米",
      message: "你好",
      createdAt: "2026-09-05T02:00:00.000Z",
    });
  });

  it("即使 row 夾帶 email／status／kind 也不會外流", () => {
    const polluted = {
      id: "8",
      nickname: "小車",
      message: "哈囉",
      created_at: new Date("2026-09-05T03:00:00.000Z"),
      email: "parent@example.com",
      status: "pending",
      kind: "story_request",
      needs_review: true,
    } as FeedbackPublicRow;

    const dto = toPublicDto(polluted);

    expect(JSON.stringify(dto)).not.toContain("parent@example.com");
    expect(JSON.stringify(dto)).not.toContain("pending");
    expect(dto).toEqual({
      id: "8",
      nickname: "小車",
      message: "哈囉",
      createdAt: "2026-09-05T03:00:00.000Z",
    });
  });

  it("createdAt 一律轉 ISO 字串", () => {
    const dto = toPublicDto({
      id: 1,
      nickname: "a",
      message: "b",
      created_at: new Date("2026-01-02T03:04:05.000Z"),
    });
    expect(dto.createdAt).toBe("2026-01-02T03:04:05.000Z");
  });
});

describe("selectPublishedFeedbackRows", () => {
  it("明確列公開欄位、不使用 SELECT *", async () => {
    await selectPublishedFeedbackRows();

    const { text } = lastCall();
    expect(text).not.toContain("SELECT *");
    for (const column of FEEDBACK_PUBLIC_COLUMNS) {
      expect(text).toContain(column);
    }
    expect(text).not.toContain("email");
    expect(text).not.toContain("needs_review");
    expect(text).not.toContain("consent_version");
  });

  it("只取 published 並依時間倒序", async () => {
    await selectPublishedFeedbackRows(10);

    const { text, values } = lastCall();
    expect(text).toContain("WHERE status =");
    expect(text).toContain("ORDER BY created_at DESC");
    expect(values[0]).toBe("published");
    expect(values[1]).toBe(10);
  });

  it("limit 會被夾在 1–100", async () => {
    await selectPublishedFeedbackRows(0);
    expect(lastCall().values[1]).toBe(1);

    await selectPublishedFeedbackRows(9999);
    expect(lastCall().values[1]).toBe(100);

    await selectPublishedFeedbackRows(Number.NaN);
    expect(lastCall().values[1]).toBe(50);
  });

  it("回傳 DB 列", async () => {
    state.rows = [
      { id: 1, nickname: "馬米", message: "你好", created_at: "2026-09-05T00:00:00.000Z" },
    ];
    const rows = await selectPublishedFeedbackRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.nickname).toBe("馬米");
  });

  it("無 DATABASE_URL 就丟錯", async () => {
    vi.stubEnv("DATABASE_URL", "");
    await expect(selectPublishedFeedbackRows()).rejects.toThrow("DATABASE_URL 未設定");
  });
});

describe("insertFeedbackMessage", () => {
  const input = {
    nickname: "馬米",
    email: "parent@example.com",
    message: "你好",
    kind: "general" as const,
    needsReview: false,
    consentVersion: "2026-09-05",
    consentedAt: new Date("2026-09-05T04:00:00.000Z"),
  };

  it("寫入 pending 狀態與 server 端 consent 欄位", async () => {
    await insertFeedbackMessage(input);

    const { text, values } = lastCall();
    expect(text).toContain("INSERT INTO feedback_messages");
    expect(values).toEqual([
      "馬米",
      "parent@example.com",
      "你好",
      "general",
      "pending",
      false,
      "2026-09-05",
      "2026-09-05T04:00:00.000Z",
    ]);
  });

  it("needs_review 命中時寫 true", async () => {
    await insertFeedbackMessage({ ...input, needsReview: true });
    expect(lastCall().values[5]).toBe(true);
  });

  it("無 DATABASE_URL 就丟錯", async () => {
    vi.stubEnv("DATABASE_URL", "");
    await expect(insertFeedbackMessage(input)).rejects.toThrow("DATABASE_URL 未設定");
  });
});

describe("selectFeedbackForEmailModeration", () => {
  const row = {
    id: 12,
    nickname: "馬米",
    message: "你好",
    status: "pending",
    needs_review: true,
    created_at: "2026-09-05T02:00:00.000Z",
    email: "parent@example.com",
  };

  it("SQL 明確列欄位，不查 email", async () => {
    state.rows = [row];
    await selectFeedbackForEmailModeration("12");

    const { text, values } = lastCall();
    expect(text).not.toContain("SELECT *");
    expect(text).not.toContain("email");
    for (const column of FEEDBACK_MODERATION_VIEW_COLUMNS) expect(text).toContain(column);
    expect(values).toEqual(["12"]);
  });

  it("轉成確認頁用的資料，就算 row 夾帶 email 也不帶出去", async () => {
    state.rows = [row];
    await expect(selectFeedbackForEmailModeration("12")).resolves.toEqual({
      id: "12",
      nickname: "馬米",
      message: "你好",
      status: "pending",
      needsReview: true,
      createdAt: "2026-09-05T02:00:00.000Z",
    });
  });

  it("查無資料回 null；id 不合法不查資料庫", async () => {
    await expect(selectFeedbackForEmailModeration("999")).resolves.toBeNull();
    expect(state.calls).toHaveLength(1);
    await expect(selectFeedbackForEmailModeration("1 OR 1=1")).resolves.toBeNull();
    expect(state.calls).toHaveLength(1);
  });
});

describe("moderateFeedbackByEmailLink", () => {
  const updates = () => state.calls.filter((call) => call.text.includes("UPDATE"));

  it.each([
    ["pending", "published"],
    ["pending", "hidden"],
    ["published", "hidden"],
    ["hidden", "published"],
  ] as const)("%s → %s 寫入一次，且只在狀態沒被改過時才寫", async (from, to) => {
    state.queue = [[{ status: from }], [{ status: to }]];

    await expect(moderateFeedbackByEmailLink("12", to)).resolves.toEqual({
      ok: true,
      outcome: "updated",
      previousStatus: from,
      status: to,
    });
    expect(updates()).toHaveLength(1);
    expect(updates()[0]?.text).toMatch(/WHERE id = .*::bigint AND status = /);
    expect(updates()[0]?.values).toEqual([to, "12", from]);
    expect(state.calls.map((call) => call.text).join()).not.toContain("email");
  });

  it("已經是目標狀態：回 unchanged，不發 UPDATE", async () => {
    state.queue = [[{ status: "published" }]];
    await expect(moderateFeedbackByEmailLink("12", "published")).resolves.toEqual({
      ok: true,
      outcome: "unchanged",
      previousStatus: "published",
      status: "published",
    });
    expect(updates()).toHaveLength(0);
  });

  it("查無資料 not_found；id 不合法不查資料庫", async () => {
    await expect(moderateFeedbackByEmailLink("12", "published")).resolves.toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(state.calls).toHaveLength(1);
    await expect(moderateFeedbackByEmailLink("abc", "published")).resolves.toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(state.calls).toHaveLength(1);
  });

  it("別人剛改成同一個狀態：重讀後回 unchanged", async () => {
    state.queue = [[{ status: "pending" }], [], [{ status: "published" }]];
    await expect(moderateFeedbackByEmailLink("12", "published")).resolves.toMatchObject({
      ok: true,
      outcome: "unchanged",
    });
  });

  it("更新前被刪掉：重讀後回 not_found", async () => {
    state.queue = [[{ status: "pending" }], [], []];
    await expect(moderateFeedbackByEmailLink("12", "published")).resolves.toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("一直被別人搶先改：最多寫兩次就回衝突，不會無限重試", async () => {
    state.queue = [
      [{ status: "pending" }],
      [],
      [{ status: "hidden" }],
      [],
      [{ status: "pending" }],
    ];
    await expect(moderateFeedbackByEmailLink("12", "published")).resolves.toEqual({
      ok: false,
      reason: "invalid_transition",
      currentStatus: "pending",
    });
    expect(updates()).toHaveLength(2);
  });

  it("畫面看到待審、實際已被隱藏：不蓋掉別人的決定", async () => {
    state.queue = [[{ status: "hidden" }]];
    await expect(moderateFeedbackByEmailLink("12", "published", "pending")).resolves.toEqual({
      ok: false,
      reason: "invalid_transition",
      currentStatus: "hidden",
    });
    expect(updates()).toHaveLength(0);
  });

  it("畫面看到的狀態在寫入前一刻才變：也不重試蓋掉", async () => {
    state.queue = [[{ status: "pending" }], [], [{ status: "hidden" }]];
    await expect(moderateFeedbackByEmailLink("12", "published", "pending")).resolves.toEqual({
      ok: false,
      reason: "invalid_transition",
      currentStatus: "hidden",
    });
    expect(updates()).toHaveLength(1);
  });
});
