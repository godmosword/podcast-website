// @vitest-environment jsdom
import React, { useRef } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFocusTrap } from "./useFocusTrap";

vi.stubGlobal("React", React);

afterEach(() => cleanup());

function Trap({ active, returnFocus }: { active: boolean; returnFocus?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(active, ref, { returnFocus });
  return (
    <div ref={ref}>
      <button type="button">inside</button>
    </div>
  );
}

function setup(returnFocus?: boolean) {
  const outside = document.createElement("button");
  outside.textContent = "outside";
  document.body.appendChild(outside);
  outside.focus();
  const view = render(<Trap active returnFocus={returnFocus} />);
  // jsdom 沒有版面（offsetParent 恆為 null），初始焦點移不進去；手動模擬使用者已在面板內。
  view.getByRole("button", { name: "inside" }).focus();
  return { outside, view };
}

describe("useFocusTrap", () => {
  it("關閉時把焦點還給開啟前的元素（預設）", () => {
    const { outside, view } = setup();
    view.rerender(<Trap active={false} />);
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it("returnFocus: false 時不自行返還，交給呼叫端", () => {
    const { outside, view } = setup(false);
    view.rerender(<Trap active={false} returnFocus={false} />);
    expect(document.activeElement?.textContent).toBe("inside");
    outside.remove();
  });
});

describe("useFocusTrap：頁面鎖住捲動時移焦點", () => {
  /** jsdom 沒有版面：從 first 按 Tab 移到 last，回傳 last 的 focus() 收到的參數。 */
  function tabToLast(overflow: string, prepare?: (panel: HTMLElement, last: HTMLElement) => void) {
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
    document.documentElement.style.overflow = overflow;
    const view = render(<TrapWithTrigger />);
    const last = view.getByRole("button", { name: "last" });
    const panel = last.parentElement as HTMLElement;
    prepare?.(panel, last);
    view.getByRole("button", { name: "first" }).focus();
    const focus = vi.spyOn(last, "focus");
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(last);
    return { focusOptions: focus.mock.calls[0]?.[0], panel };
  }

  /** 高 200 的面板，last 在面板裡的 lastTop（高 40），跟著 scrollTop 走。 */
  const panelWithLastAt = (lastTop: number, overflowY = "auto") => (panel: HTMLElement, last: HTMLElement) => {
    panel.style.overflowY = overflowY;
    vi.spyOn(panel, "clientHeight", "get").mockReturnValue(200);
    vi.spyOn(panel, "scrollHeight", "get").mockReturnValue(1000);
    vi.spyOn(panel, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 200));
    vi.spyOn(last, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, lastTop - panel.scrollTop, 100, 40),
    );
  };

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.style.overflow = "";
  });

  // WebKit 在 focus() 返回之後才捲頁面，事後還原來不及，所以要一開始就不讓它捲。
  it("鎖住時叫瀏覽器不要為了焦點捲頁面", () => {
    expect(tabToLast("hidden").focusOptions).toEqual({ preventScroll: true });
  });

  it("沒鎖住的浮層照瀏覽器預設捲動", () => {
    expect(tabToLast("").focusOptions).toBeUndefined();
  });

  it("鎖住時，面板自己捲到焦點那一列（放在中間）", () => {
    expect(tabToLast("hidden", panelWithLastAt(500)).panel.scrollTop).toBe(420);
  });

  it("焦點那一列已經整個看得到，面板不動", () => {
    expect(tabToLast("hidden", panelWithLastAt(100)).panel.scrollTop).toBe(0);
  });

  it("面板外面的捲動容器不動", () => {
    const { panel } = tabToLast("hidden", (inner, last) => {
      panelWithLastAt(500)(inner.parentElement as HTMLElement, last);
    });
    expect(panel.parentElement?.scrollTop).toBe(0);
  });

  it("不能捲的面板不動", () => {
    expect(tabToLast("hidden", panelWithLastAt(500, "hidden")).panel.scrollTop).toBe(0);
  });
});

function TrapWithTrigger() {
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useFocusTrap(true, ref, { include: [triggerRef] });
  return (
    <>
      <button type="button" ref={triggerRef}>
        trigger
      </button>
      <div ref={ref}>
        <button type="button">first</button>
        <button type="button">last</button>
      </div>
      <button type="button">background</button>
    </>
  );
}

describe("useFocusTrap：include 把容器外的觸發器一起算進 Tab 環繞", () => {
  it("初始焦點仍在容器第一項；Tab 從最後一項繞到觸發器，Shift+Tab 從觸發器繞回最後一項", () => {
    // jsdom 沒有版面：讓每個元素都算「看得到」
    const spy = vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
    const view = render(<TrapWithTrigger />);
    const trigger = view.getByRole("button", { name: "trigger" });
    const first = view.getByRole("button", { name: "first" });
    const last = view.getByRole("button", { name: "last" });
    expect(document.activeElement).toBe(first);

    last.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(trigger);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(last);
    spy.mockRestore();
  });
});

describe("useFocusTrap：Tab 一律由 trap 自己移（Safari 預設 Tab 不停在連結上）", () => {
  it("中間的項目按 Tab 也由 trap 決定下一個，不交給瀏覽器（攔下預設行為）", () => {
    const spy = vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
    const view = render(<TrapWithTrigger />);
    const trigger = view.getByRole("button", { name: "trigger" });
    const first = view.getByRole("button", { name: "first" });
    const last = view.getByRole("button", { name: "last" });
    first.focus();
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    document.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    // 焦點掉到 body（例如 Safari 把連結跳過）時，下一次 Tab 回到環繞的第一個
    (document.activeElement as HTMLElement).blur();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(trigger);
    spy.mockRestore();
  });
});
