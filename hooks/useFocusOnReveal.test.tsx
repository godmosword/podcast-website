// @vitest-environment jsdom
import React, { useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFocusOnReveal } from "./useFocusOnReveal";

vi.stubGlobal("React", React);

afterEach(() => cleanup());

function Reveal({ lateHeading = false }: { lateHeading?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [headingReady, setHeadingReady] = useState(!lateHeading);
  useFocusOnReveal(ref, open);
  return (
    <div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}>
          想聊一下
        </button>
      ) : null}
      <div ref={ref}>
        {open && headingReady ? (
          <h2 tabIndex={-1}>一起想想看</h2>
        ) : null}
      </div>
      <button type="button" onClick={() => setHeadingReady(true)}>
        載入完成
      </button>
    </div>
  );
}

describe("useFocusOnReveal", () => {
  it("展開後焦點移到標題，不掉回 body", () => {
    render(<Reveal />);
    const toggle = screen.getByRole("button", { name: "想聊一下" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "一起想想看" }));
  });

  it("標題晚一點才出現（動態載入）時，出現後才聚焦", async () => {
    render(<Reveal lateHeading />);
    fireEvent.click(screen.getByRole("button", { name: "想聊一下" }));
    expect(screen.queryByRole("heading", { name: "一起想想看" })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "載入完成" }));
    });
    // MutationObserver 是 microtask，等一輪。
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "一起想想看" }));
  });

  it("沒有打開就不動焦點", () => {
    render(<Reveal />);
    const toggle = screen.getByRole("button", { name: "想聊一下" });
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
  });
});
