// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import FeedbackModerateActions from "./FeedbackModerateActions";

vi.stubGlobal("React", React);

const fetchMock = vi.fn();
const scrollMock = vi.fn();

const PROPS = {
  id: "12",
  exp: 1_798_466_400,
  intent: "published",
  approve: { action: "published", sig: "sig-approve" },
  hide: { action: "hidden", sig: "sig-hide" },
  currentStatus: "pending",
} as const;

function reply(status: number, body: unknown): void {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

const approve = () => screen.getByRole("button", { name: "確認核准上牆" });
const hide = () => screen.getByRole("button", { name: "確認隱藏" });
const blocked = (button: HTMLElement) => button.getAttribute("aria-disabled") === "true";
const notice = () => screen.getByRole("status").textContent;

function sentBody(): Record<string, unknown> {
  const init = fetchMock.mock.lastCall?.[1] as RequestInit;
  return JSON.parse(String(init.body)) as Record<string, unknown>;
}

beforeEach(() => {
  fetchMock.mockReset();
  scrollMock.mockReset();
  // jsdom 沒有實作捲動
  Element.prototype.scrollIntoView = scrollMock;
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(cleanup);

describe("FeedbackModerateActions", () => {
  test("只是打開頁面不會送出任何請求", () => {
    render(<FeedbackModerateActions {...PROPS} />);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(notice()).toBe("");
  });

  test("從信裡點進來的動作排第一", () => {
    const { rerender } = render(<FeedbackModerateActions {...PROPS} />);
    expect(screen.getAllByRole("button")[0]).toBe(approve());
    rerender(<FeedbackModerateActions {...PROPS} intent="hidden" />);
    expect(screen.getAllByRole("button")[0]).toBe(hide());
  });

  test("核准：送出核准的簽章與畫面上的狀態，完成後更新狀態", async () => {
    reply(200, { ok: true, outcome: "updated", status: "published" });
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());

    await waitFor(() => expect(notice()).toContain("已核准上牆"));
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
    expect(url).toBe("/api/feedback/moderate");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(sentBody()).toEqual({
      id: "12",
      action: "published",
      exp: PROPS.exp,
      sig: "sig-approve",
      expectedStatus: "pending",
    });
    expect(screen.getByText("已上牆")).toBeTruthy();
  });

  test("完成後可以改主意：第二次帶新的狀態", async () => {
    reply(200, { ok: true, outcome: "updated", status: "published" });
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());
    await screen.findByText("已上牆");

    reply(200, { ok: true, outcome: "updated", status: "hidden" });
    fireEvent.click(hide());
    await waitFor(() =>
      expect(notice()).toContain("不會出現在留言牆"),
    );
    expect(sentBody()).toMatchObject({
      action: "hidden",
      sig: "sig-hide",
      expectedStatus: "published",
    });
  });

  test("送出期間兩個按鈕都停用，連點只送一次，鍵盤焦點留在原按鈕", async () => {
    let finish: (value: Response) => void = () => {};
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)));
    render(<FeedbackModerateActions {...PROPS} />);
    approve().focus();
    fireEvent.click(approve());
    fireEvent.click(approve());

    expect(blocked(approve())).toBe(true);
    expect(blocked(hide())).toBe(true);
    expect(document.activeElement).toBe(approve());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    finish(new Response(JSON.stringify({ ok: true, outcome: "unchanged", status: "published" })));
    await waitFor(() => expect(notice()).toContain("沒有變更"));
    expect(blocked(hide())).toBe(false);
    expect(document.activeElement).toBe(approve());
  });

  test.each([
    [400, "malformed", "連結無效"],
    [401, "bad_signature", "連結無效"],
    [403, "cross_origin", "請直接從通知信的連結開啟"],
    [404, "not_found", "這則留言已不存在"],
    [409, "invalid_transition", "請重新整理頁面"],
    [410, "expired", "連結已過期"],
    [503, "db_error", "目前無法更新"],
    [500, "unknown", "目前無法更新"],
  ])("%s %s 顯示對應說明", async (status, reason, text) => {
    reply(status, { ok: false, reason });
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());
    await waitFor(() => expect(notice()).toContain(text));
    expect(blocked(approve())).toBe(false);
    // 長留言時結果可能在畫面外，要捲到看得見
    await waitFor(() => expect(scrollMock).toHaveBeenCalledWith({ block: "nearest" }));
  });

  test("停在頁面上直到連結過期：給一條直接到後台的連結", async () => {
    reply(410, { ok: false, reason: "expired" });
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());
    const link = await screen.findByRole("link", { name: "前往留言審核後台" });
    expect(link.getAttribute("href")).toBe("/studio/feedback");
  });

  test("別人先處理過：換成最新狀態並說明，再按一次才照新狀態送出", async () => {
    reply(409, { ok: false, reason: "invalid_transition", currentStatus: "hidden" });
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());
    await waitFor(() => expect(notice()).toContain("另一位審核者已改成「已隱藏」，這次沒有更新"));
    expect(screen.getByText("已隱藏")).toBeTruthy();
    expect(blocked(hide())).toBe(true);

    reply(200, { ok: true, outcome: "updated", status: "published" });
    fireEvent.click(approve());
    await waitFor(() => expect(notice()).toContain("已核准上牆"));
    expect(sentBody()).toMatchObject({ action: "published", expectedStatus: "hidden" });
  });

  test("已經是目標狀態：同一位置再按一下不會送出，也不會按到相反動作", async () => {
    reply(200, { ok: true, outcome: "updated", status: "hidden" });
    render(<FeedbackModerateActions {...PROPS} intent="hidden" />);
    fireEvent.click(hide());
    await waitFor(() => expect(notice()).toContain("不會出現在留言牆"));
    fireEvent.click(hide());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")[0]).toBe(hide());
  });

  test.each([
    ["hidden", "hidden", "這則留言已經是「已隱藏」，不用再按"],
    ["published", "hidden", "按「確認核准上牆」會改成公開"],
    ["hidden", "published", "按「確認隱藏」會從留言牆撤下"],
  ] as const)("從信裡點 %s、打開時已是 %s：在按鈕下方說明", (intent, currentStatus, text) => {
    render(<FeedbackModerateActions {...PROPS} intent={intent} currentStatus={currentStatus} />);
    expect(notice()).toContain(text);
    expect(blocked(currentStatus === "hidden" ? hide() : approve())).toBe(true);
  });

  test("斷線或回應不是 JSON：說沒收到結果，不說沒更新（可能已經寫入）", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    render(<FeedbackModerateActions {...PROPS} />);
    fireEvent.click(approve());
    await waitFor(() => expect(notice()).toContain("沒有收到結果，請再按一次確認"));
    expect((fetchMock.mock.lastCall?.[1] as RequestInit).signal).toBeInstanceOf(AbortSignal);

    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 200 }));
    fireEvent.click(hide());
    await waitFor(() => expect(blocked(hide())).toBe(false));
    expect(notice()).toContain("沒有收到結果");
  });
});
