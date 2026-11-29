// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsletterSubscribeForm } from "./NewsletterSubscribeForm";

vi.stubGlobal("React", React);

afterEach(cleanup);

describe("NewsletterSubscribeForm", () => {
  it("沒開放時只有關閉提示，不出 email 欄位與送出鈕", () => {
    render(<NewsletterSubscribeForm open={false} />);
    expect(screen.getByRole("region", { name: "訂閱電子報" }).textContent).toContain("電子報訂閱還沒開放");
    expect(screen.queryByLabelText("電子信箱")).toBeNull();
    expect(screen.queryByRole("button", { name: "訂閱" })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("開放時是可以填的表單", () => {
    render(<NewsletterSubscribeForm open />);
    expect(screen.getByRole("form", { name: "訂閱電子報" })).toBeTruthy();
    expect(screen.getByLabelText("電子信箱")).toBeTruthy();
    expect(screen.getByRole("button", { name: "訂閱" })).toBeTruthy();
  });
});
