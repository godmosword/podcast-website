// @vitest-environment jsdom
import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameInput, type GameInputSnapshot } from "./useGameInput";

let frames = new Map<number, FrameRequestCallback>();
let nextId = 1;

/** 跑一幀：只執行這一刻已排好的回呼，回傳執行了幾個。 */
function frame(): number {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
  return due.length;
}

type FakePad = { buttons: { pressed: boolean }[]; axes: number[] };
let pads: (FakePad | null)[] = [];

beforeEach(() => {
  frames = new Map();
  pads = [];
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    const id = nextId++;
    frames.set(id, cb);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => pads });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "getGamepads");
});

describe("useGameInput", () => {
  it("沒有按鍵也沒有手把時不排任何一幀", () => {
    const onFrame = vi.fn();
    renderHook(() => useGameInput(onFrame));
    frame();
    expect(frame()).toBe(0);
  });

  it("按下送 pressed、按住每幀回報、放開送一次 released 後停下", () => {
    const seen: string[] = [];
    const onFrame = (input: GameInputSnapshot) =>
      seen.push(
        [
          input.wasPressed("move-left") ? "down" : "",
          input.isHeld("move-left") ? "held" : "",
          input.wasReleased("move-left") ? "up" : "",
        ].join("/"),
      );
    renderHook(() => useGameInput(onFrame));
    frame();
    seen.length = 0;

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    frame();
    frame();
    fireEvent.keyUp(window, { key: "ArrowLeft" });
    frame();
    expect(seen).toEqual(["down/held/", "/held/", "//up"]);
    expect(frame()).toBe(0);
  });

  it("同一幀內按下又放開，兩件事都看得到", () => {
    const seen: boolean[][] = [];
    renderHook(() =>
      useGameInput((input) => seen.push([input.wasPressed("pause"), input.wasReleased("pause")])),
    );
    frame();
    seen.length = 0;
    fireEvent.keyDown(window, { key: "p" });
    fireEvent.keyUp(window, { key: "p" });
    frame();
    expect(seen).toEqual([[true, true]]);
  });

  it("手把接上後持續輪詢，拔掉後停下", () => {
    const pressed = vi.fn();
    renderHook(() => useGameInput((input) => input.wasPressed("action") && pressed()));
    frame();
    expect(frame()).toBe(0);

    const pad: FakePad = { buttons: [{ pressed: false }], axes: [0, 0] };
    pads = [pad];
    fireEvent(window, new Event("gamepadconnected"));
    frame();
    frame();
    pad.buttons[0].pressed = true;
    frame();
    expect(pressed).toHaveBeenCalledTimes(1);

    pad.buttons[0].pressed = false;
    frame();
    pads = [null];
    frame();
    expect(frame()).toBe(0);
  });

  it("進場前就接著的手把也會輪詢", () => {
    pads = [{ buttons: [{ pressed: true }], axes: [0, 0] }];
    const onFrame = vi.fn();
    renderHook(() => useGameInput(onFrame));
    frame();
    frame();
    expect(onFrame).toHaveBeenCalledTimes(2);
  });

  it("卸載後不留監聽與未跑的幀", () => {
    const onFrame = vi.fn();
    const { unmount } = renderHook(() => useGameInput(onFrame));
    fireEvent.keyDown(window, { key: "a" });
    unmount();
    onFrame.mockClear();
    fireEvent.keyDown(window, { key: "a" });
    expect(frame()).toBe(0);
    expect(onFrame).not.toHaveBeenCalled();
  });
});

/** keyup 不一定會送到：切走視窗、按著 ⌘、拔掉手把。沒送到也要算放開，不然那顆鍵下一次按會沒反應。 */
describe("useGameInput：沒收到放開事件也不會卡鍵", () => {
  /** 每幀記下「剛按下／按著」，方便看下一次按還算不算新的一次。 */
  const record = (action: Parameters<GameInputSnapshot["isHeld"]>[0]) => {
    const seen: string[] = [];
    renderHook(() =>
      useGameInput((input) =>
        seen.push(`${input.wasPressed(action) ? "down" : ""}/${input.isHeld(action) ? "held" : ""}`),
      ),
    );
    frame();
    seen.length = 0;
    return seen;
  };
  const hidePage = (hidden: boolean) => {
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
    fireEvent(document, new Event("visibilitychange", { bubbles: true }));
  };
  afterEach(() => void Reflect.deleteProperty(document, "hidden"));

  it.each([
    ["視窗失焦", () => fireEvent.blur(window)],
    ["頁面被切到背景", () => hidePage(true)],
    ["按著 ⌘ 時放開，只收到 ⌘ 的 keyup", () => fireEvent.keyUp(window, { key: "Meta" })],
  ])("%s：算放開、停止輪詢，回來再按算新的一次", (_name, lose) => {
    const seen = record("move-up");
    fireEvent.keyDown(window, { key: "ArrowUp" });
    frame();
    lose();
    frame();
    expect(seen).toEqual(["down/held", "/"]);
    expect(frame()).toBe(0);

    fireEvent.keyDown(window, { key: "ArrowUp" });
    frame();
    expect(seen.at(-1)).toBe("down/held");
  });

  it("頁面回到前景不會清掉正按著的鍵", () => {
    const seen = record("move-up");
    fireEvent.keyDown(window, { key: "ArrowUp" });
    hidePage(false);
    frame();
    expect(seen).toEqual(["down/held"]);
  });

  it("切走再回來時手還按著：系統重複送的 keydown 不算新的一次，但照樣不捲頁", () => {
    const seen = record("move-up");
    fireEvent.keyDown(window, { key: "ArrowUp" });
    frame();
    fireEvent.blur(window);
    frame();
    seen.length = 0;
    expect(fireEvent.keyDown(window, { key: "ArrowUp", repeat: true })).toBe(false);
    frame();
    expect(seen).not.toContain("down/held");
    expect(frame()).toBe(0);
  });

  it.each(["metaKey", "ctrlKey", "altKey"])("%s 組合鍵是瀏覽器的快捷鍵，不當成遊戲按鍵也不攔", (modifier) => {
    const seen = record("move-left");
    expect(fireEvent.keyDown(window, { key: "a", [modifier]: true })).toBe(true);
    frame();
    expect(seen.join()).not.toContain("held");
    expect(frame()).toBe(0);
  });

  it("手把按著時拔掉：算放開並停止輪詢", () => {
    pads = [{ buttons: [{ pressed: true }], axes: [0, 0] }];
    const seen = record("action");
    frame();
    expect(seen).toEqual(["/held"]);
    pads = [null];
    frame();
    expect(seen.at(-1)).toBe("/");
    expect(frame()).toBe(0);
  });

  it("搖桿回正就放開；沒有十字鍵的手把也一樣", () => {
    const pad: FakePad = { buttons: [{ pressed: false }], axes: [-1, 0] };
    pads = [pad];
    const seen = record("move-left");
    frame();
    pad.axes = [0, 0];
    frame();
    expect(seen).toEqual(["/held", "/"]);
  });

  it("接著沒在按的手把，不會把鍵盤按著的鍵放掉", () => {
    pads = [{ buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0, 0] }];
    const seen = record("move-up");
    fireEvent.keyDown(window, { key: "ArrowUp" });
    frame();
    frame();
    expect(seen).toEqual(["down/held", "/held"]);
  });
});
