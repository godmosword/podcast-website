import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

const state = vi.hoisted(() => ({ configured: false, official: false }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/lib/feedback/studio-feedback-auth", () => ({
  isFeedbackModerationConfigured: () => state.configured,
}));
vi.mock("@/lib/site-edition", () => ({
  isOfficialEdition: () => state.official,
}));
vi.mock("@/components/studio/FeedbackModerationPanel", () => ({
  default: () => <div>審核面板</div>,
}));

describe("留言審核頁", () => {
  beforeEach(() => {
    state.configured = false;
    state.official = false;
  });

  it("官網沒設審核密語：404，不把環境變數名稱印給訪客", async () => {
    state.official = true;
    const { default: Page } = await import("./page");
    expect(() => Page()).toThrow("NEXT_NOT_FOUND");
  });

  it("官網設好密語：照常顯示審核面板", async () => {
    state.official = true;
    state.configured = true;
    const { default: Page } = await import("./page");
    const html = renderToStaticMarkup(<Page />);
    expect(html).toContain("審核面板");
    expect(html).not.toContain("FEEDBACK_MODERATION_SECRET");
  });

  it("實驗站設好密語：照常顯示審核面板", async () => {
    state.configured = true;
    const { default: Page } = await import("./page");
    const html = renderToStaticMarkup(<Page />);
    expect(html).toContain("審核面板");
  });

  it("實驗站沒設密語：維持說明頁，方便部署時看出少設了什麼", async () => {
    const { default: Page } = await import("./page");
    const html = renderToStaticMarkup(<Page />);
    expect(html).toContain("FEEDBACK_MODERATION_SECRET");
  });
});
