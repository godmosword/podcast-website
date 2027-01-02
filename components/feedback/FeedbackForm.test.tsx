// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import FeedbackForm from "./FeedbackForm";
import {
  FEEDBACK_HONEYPOT_FIELD,
  type FeedbackActionState,
} from "@/lib/feedback/feedback-action";
import {
  FEEDBACK_EMAIL_LABEL,
  FEEDBACK_LOADING_LABEL,
  FEEDBACK_MAILTO_LINK,
  FEEDBACK_MESSAGE_FIELD_ID,
  FEEDBACK_MESSAGE_LABEL,
  FEEDBACK_NICKNAME_LABEL,
  FEEDBACK_PARENT_CONSENT_LABEL,
  FEEDBACK_PARENT_NOTE,
  FEEDBACK_PARENT_REQUIRED,
  FEEDBACK_SUBMIT_LABEL,
  FEEDBACK_SUCCESS,
  FEEDBACK_UNAVAILABLE,
} from "@/lib/feedback/feedback-copy";
import { FEEDBACK_PARENT_FIELD } from "@/lib/feedback/feedback-action";
import { feedbackMailtoHref } from "@/lib/contact";

vi.stubGlobal("React", React);

const { submitFeedback } = vi.hoisted(() => ({
  submitFeedback: vi.fn(async (): Promise<FeedbackActionState> => ({
    status: "success",
    message: FEEDBACK_SUCCESS,
  })),
}));

vi.mock("@/app/feedback/actions", () => ({
  submitFeedback,
}));

afterEach(() => {
  cleanup();
  submitFeedback.mockReset();
  submitFeedback.mockResolvedValue({
    status: "success",
    message: FEEDBACK_SUCCESS,
  });
});

const REMOVED_COPY = [
  "這個當做蒐集資料，不會顯示在畫面上。",
  "你最想說的話",
  "先選一句試試看",
  "也歡迎寫下想聽的故事。",
  "給家長",
  "可以讓孩子說、爸媽幫忙打字。",
  "家長同意、馬米看過之後，才會貼上牆。",
  "請先勾選兩項同意，才能送出。",
  "馬米暫時用 email 收信。",
  "想聽挖土機",
  "最喜歡小紅賽車",
  "謝謝馬米說故事",
];

describe("FeedbackForm", () => {
  test("available 時立刻有欄位，沒有載入中", () => {
    render(<FeedbackForm available />);
    expect(screen.queryByText(FEEDBACK_LOADING_LABEL)).toBeNull();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(document.body.textContent).not.toContain("寫給馬米");
    expect(document.body.textContent).not.toContain("寫下想聽的故事再送出。");
    expect(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: FEEDBACK_EMAIL_LABEL })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL })).toBeTruthy();
    const messageLabel = document.querySelector(`label[for="${FEEDBACK_MESSAGE_FIELD_ID}"]`);
    expect(messageLabel?.textContent).toBe(FEEDBACK_MESSAGE_LABEL);
    expect(messageLabel?.className).not.toMatch(/sr-only/);
    expect(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL })).toBeTruthy();
    expect(screen.queryByRole("link", { name: FEEDBACK_MAILTO_LINK })).toBeNull();
    expect(screen.queryByText(FEEDBACK_UNAVAILABLE)).toBeNull();
  });

  test("信箱選填、暱稱必填，且不畫已刪文案與起頭 chip", () => {
    render(<FeedbackForm available />);
    const nickname = screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL });
    const email = screen.getByRole("textbox", { name: FEEDBACK_EMAIL_LABEL });
    expect(nickname.getAttribute("required")).not.toBeNull();
    expect(email.getAttribute("required")).toBeNull();
    expect(email.getAttribute("name")).toBe("email");
    for (const copy of REMOVED_COPY) {
      expect(document.body.textContent).not.toContain(copy);
    }
    expect(screen.queryByRole("button", { name: "想聽挖土機" })).toBeNull();
  });

  test("unavailable 時仍畫欄位，停用站內送出並保留 mailto 備援", () => {
    render(<FeedbackForm available={false} />);
    expect(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toBeTruthy();
    expect(screen.getByText(FEEDBACK_UNAVAILABLE)).toBeTruthy();
    const submit = screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL });
    expect(submit.hasAttribute("disabled")).toBe(true);
    const link = screen.getByRole("link", { name: FEEDBACK_MAILTO_LINK });
    expect(link.getAttribute("href")).toBe(feedbackMailtoHref());
    expect(document.body.textContent).not.toContain("馬米暫時用 email 收信。");

    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }), {
      target: { value: "小車" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }), {
      target: { value: "想聽下一集" },
    });
    expect(link.getAttribute("href")).toBe(
      feedbackMailtoHref({ nickname: "小車", message: "想聽下一集" }),
    );

    fireEvent.click(submit);
    expect(submitFeedback).not.toHaveBeenCalled();
  });

  test("蜜罐在 DOM 但不進可及樹", () => {
    render(<FeedbackForm available />);
    const honey = document.querySelector(`input[name="${FEEDBACK_HONEYPOT_FIELD}"]`);
    expect(honey).toBeTruthy();
    expect(honey?.closest("[aria-hidden='true']")).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "網站" })).toBeNull();
  });

  test("沒勾家長確認不能送出，並顯示明確提示", async () => {
    render(<FeedbackForm available />);
    expect(document.body.textContent).toContain(FEEDBACK_PARENT_NOTE);
    expect(screen.getByRole("link", { name: "隱私說明" }).getAttribute("href")).toBe("/privacy");
    const box = screen.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL });
    expect(box.getAttribute("required")).not.toBeNull();
    expect(box.getAttribute("name")).toBe(FEEDBACK_PARENT_FIELD);
    expect((box as HTMLInputElement).checked).toBe(false);
    expect(screen.getAllByRole("textbox")).toHaveLength(3);
    expect(document.body.textContent).not.toContain("請先勾選兩項同意，才能送出。");

    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }), {
      target: { value: "小車" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }), {
      target: { value: "謝謝馬米" },
    });
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }));
    expect(submitFeedback).not.toHaveBeenCalled();
    expect((await screen.findByRole("alert")).textContent).toBe(FEEDBACK_PARENT_REQUIRED);

    fireEvent.click(box);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }).hasAttribute("disabled"),
      ).toBe(false);
      expect(screen.queryByText(FEEDBACK_PARENT_REQUIRED)).toBeNull();
    });
  });

  test("Action 回 unavailable 時表單仍在，mailto 帶入草稿", async () => {
    submitFeedback.mockResolvedValue({
      status: "unavailable",
      message: FEEDBACK_UNAVAILABLE,
    });
    render(<FeedbackForm available />);
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }), {
      target: { value: "Bonbon" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_EMAIL_LABEL }), {
      target: { value: "parent@example.com" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }), {
      target: { value: "謝謝馬米" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }));

    const link = await screen.findByRole("link", { name: FEEDBACK_MAILTO_LINK });
    expect(link.getAttribute("href")).toBe(
      feedbackMailtoHref({ nickname: "Bonbon", message: "謝謝馬米" }),
    );
    expect((await screen.findByRole("alert")).textContent).toBe(FEEDBACK_UNAVAILABLE);
    expect(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL })).toBeTruthy();
    expect(
      (screen.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL }) as HTMLInputElement)
        .checked,
    ).toBe(true);
  });

  test("React 19 重設表單後仍把家長勾選同步回畫面，再次送出不會被靜默擋下", async () => {
    submitFeedback.mockResolvedValue({
      status: "unavailable",
      message: FEEDBACK_UNAVAILABLE,
    });
    render(<FeedbackForm available />);
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }), {
      target: { value: "Bonbon" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }), {
      target: { value: "謝謝馬米" },
    });
    const box = screen.getByRole("checkbox", {
      name: FEEDBACK_PARENT_CONSENT_LABEL,
    }) as HTMLInputElement;
    fireEvent.click(box);
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }));

    await waitFor(() => {
      expect(submitFeedback).toHaveBeenCalledTimes(1);
    });
    expect((await screen.findByRole("alert")).textContent).toBe(FEEDBACK_UNAVAILABLE);

    const form = document.querySelector("form");
    expect(form).toBeTruthy();
    box.checked = false;
    fireEvent.reset(form!);
    await waitFor(() => {
      expect(box.checked).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }));
    await waitFor(() => {
      expect(submitFeedback).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByText(FEEDBACK_PARENT_REQUIRED)).toBeNull();
  });

  test("成功後表單仍在、欄位清空、status 讀成功句", async () => {
    render(<FeedbackForm available />);
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }), {
      target: { value: "Bonbon" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: FEEDBACK_MESSAGE_LABEL }), {
      target: { value: "謝謝馬米" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL }));

    await waitFor(() => {
      expect(submitFeedback).toHaveBeenCalled();
    });

    expect((await screen.findByRole("status")).textContent).toBe(FEEDBACK_SUCCESS);
    await waitFor(() => {
      expect(
        (screen.getByRole("textbox", { name: FEEDBACK_NICKNAME_LABEL }) as HTMLInputElement)
          .value,
      ).toBe("");
      expect(
        (screen.getByRole("checkbox", { name: FEEDBACK_PARENT_CONSENT_LABEL }) as HTMLInputElement)
          .checked,
      ).toBe(false);
    });
    expect(screen.getByRole("button", { name: FEEDBACK_SUBMIT_LABEL })).toBeTruthy();
  });
});
