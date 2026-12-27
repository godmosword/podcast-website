import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FeedbackModerationViewDto } from "@/lib/feedback-db";
import { signFeedbackEmailLink } from "@/lib/feedback-moderation-token";
import FeedbackModeratePage, { dynamic, metadata } from "./page";

vi.stubGlobal("React", React);

const state = vi.hoisted(() => ({
  message: null as unknown,
  error: null as Error | null,
  reads: 0,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/feedback-db", () => ({
  selectFeedbackForEmailModeration: async () => {
    state.reads += 1;
    if (state.error) throw state.error;
    return state.message;
  },
}));

const MESSAGE: FeedbackModerationViewDto = {
  id: "12",
  nickname: "小車迷",
  message: "第一行\n<script>alert(1)</script>",
  status: "pending",
  needsReview: false,
  createdAt: "2026-12-26T17:30:00.000Z",
};

const futureExp = () => Math.floor(Date.now() / 1000) + 3600;

function query(exp = futureExp()): Record<string, string | string[] | undefined> {
  return {
    id: "12",
    action: "published",
    exp: String(exp),
    sig: signFeedbackEmailLink({ id: "12", action: "published", exp }),
  };
}

async function render(params: Record<string, string | string[] | undefined>): Promise<string> {
  return renderToStaticMarkup(
    await FeedbackModeratePage({ searchParams: Promise.resolve(params) }),
  );
}

beforeEach(() => {
  vi.stubEnv("FEEDBACK_MODERATION_SECRET", "test-secret-do-not-use");
  state.message = MESSAGE;
  state.error = null;
  state.reads = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("留言審核確認頁", () => {
  it("不進索引、不送 Referer、不靜態化", () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
    expect(dynamic).toBe("force-dynamic");
  });

  it("有效連結：顯示編號、台北時間、暱稱、全文、狀態與兩個確認按鈕", async () => {
    const html = await render(query());
    expect(html).toContain("#12");
    // 日期和時間之間的空白依 Node 版本不同（一般空白或 U+2009）
    expect(html).toMatch(/2026\/12\/27\s01:30/);
    expect(html).toContain("小車迷");
    expect(html).toContain("第一行\n&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("待審");
    expect(html).toContain("確認核准上牆");
    expect(html).toContain("確認隱藏");
    expect(html).toContain('href="/feedback"');
    expect(html).not.toContain("可能含個人資料");
    // 沒有會自動送出的表單
    expect(html).not.toContain("<form");
  });

  it("疑似個資有警示", async () => {
    state.message = { ...MESSAGE, needsReview: true };
    expect(await render(query())).toContain("可能含個人資料，請確認後再核准");
  });

  it("已經是連結的目標狀態：加註說明，按鈕仍在", async () => {
    state.message = { ...MESSAGE, status: "published" };
    const html = await render(query());
    expect(html).toContain("這則留言已經是「已上牆」");
    expect(html).toContain("確認隱藏");
  });

  it.each([
    ["缺參數", () => ({})],
    ["竄改動作", () => ({ ...query(), action: "hidden" })],
    ["參數重複", () => ({ ...query(), id: ["12", "13"] })],
  ])("%s：顯示錯誤，不讀資料庫", async (_name, params) => {
    const html = await render(params());
    expect(html).toContain("這個審核連結無效");
    expect(html).toContain('href="/studio/feedback"');
    expect(html).not.toContain("小車迷");
    expect(html).not.toContain("確認核准上牆");
    expect(state.reads).toBe(0);
  });

  it("過期：說明 7 天效期，不讀資料庫", async () => {
    const html = await render(query(Math.floor(Date.now() / 1000) - 1));
    expect(html).toContain("已超過 7 天效期");
    expect(state.reads).toBe(0);
  });

  it("沒設密語：不露出環境變數名稱", async () => {
    const params = query();
    vi.stubEnv("FEEDBACK_MODERATION_SECRET", "");
    const html = await render(params);
    expect(html).toContain("審核功能尚未設定完成");
    // 後台用同一個密語，這時也打不開
    expect(html).not.toContain("/studio/feedback");
    expect(html).not.toContain("FEEDBACK_MODERATION_SECRET");
  });

  it("留言已刪除", async () => {
    state.message = null;
    expect(await render(query())).toContain("這則留言已不存在");
  });

  it("資料庫出錯：請稍後再試，紀錄不帶錯誤內容", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.error = new Error("postgresql://user:pw@host/db failed");
    const html = await render(query());
    expect(html).toContain("目前無法讀取留言");
    expect(html).not.toContain("postgresql://");
    expect(JSON.stringify(log.mock.calls)).not.toContain("postgresql://");
  });
});
