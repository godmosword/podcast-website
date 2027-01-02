// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { GameAdapter, GameInstance, GameStatus } from "@/lib/gamekit/adapter";
import GameHost from "./GameHost";

vi.stubGlobal("React", React);
vi.mock("@/components/site/ThemeToggle", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, "hidden");
});

it("按著方向鍵切到別的分頁：遊戲暫停，也要收到放開，回來第一下才有反應", async () => {
  window.matchMedia ??= ((media: string) =>
    ({ matches: false, media, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
  let status: GameStatus = "playing";
  const held = new Set<string>();
  const instance = {
    getStatus: () => status,
    getScore: () => 0,
    start() {},
    pause: () => void (status = "paused"),
    resume: () => void (status = "playing"),
    restart() {},
    dispose() {},
    setAction: (action: string, pressed: boolean) => void (pressed ? held.add(action) : held.delete(action)),
    renderOverlay: () => null,
  } as unknown as GameInstance;
  render(<GameHost adapter={{ id: "orange-express", create: () => instance } as GameAdapter} />);

  fireEvent.keyDown(window, { key: "ArrowUp" });
  await waitFor(() => expect([...held]).toEqual(["move-up"]));

  fireEvent.blur(window);
  Object.defineProperty(document, "hidden", { configurable: true, value: true });
  fireEvent(document, new Event("visibilitychange", { bubbles: true }));
  expect(status).toBe("paused");
  await waitFor(() => expect([...held]).toEqual([]));
});
