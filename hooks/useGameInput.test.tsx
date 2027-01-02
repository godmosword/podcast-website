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
