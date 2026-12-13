// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { createElement, StrictMode, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRELOAD_COVER_FALLBACK_MS } from "@/lib/games/dino-sushi/image-preload";
import { DINO_SUSHI_ESSENTIAL_SRCS, DINO_SUSHI_EXTRA_SRCS, useDinoSushiPreload } from "./useDinoSushiPreload";

const requested: string[] = [];
const ALL = [...DINO_SUSHI_ESSENTIAL_SRCS, ...DINO_SUSHI_EXTRA_SRCS];

beforeEach(() => {
  vi.useFakeTimers();
  requested.length = 0;
  vi.stubGlobal(
    "Image",
    class {
      decoding = "auto";
      set src(value: string) {
        if (value) requested.push(value);
      }
      decode() {
        return new Promise<void>(() => {});
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useDinoSushiPreload（看板 3-2）", () => {
  it("必要的是店面、食材與多多一開始的表情；其他局內表情晚點用。甜甜與牙刷不進廚房預載", () => {
    expect(DINO_SUSHI_ESSENTIAL_SRCS[0]).toContain("/shop/sm/");
    expect(DINO_SUSHI_ESSENTIAL_SRCS.at(-1)).toContain("/duoduo/sm/");
    expect(DINO_SUSHI_EXTRA_SRCS.some((src) => src.includes("toothbrush") || src.includes("sticker-sweet"))).toBe(false);
    expect(DINO_SUSHI_EXTRA_SRCS).not.toContain(DINO_SUSHI_ESSENTIAL_SRCS.at(-1));
    expect(new Set(ALL).size).toBe(ALL.length);
  });

  it("封面還沒載完：不抓廚房素材", () => {
    renderHook(() => useDinoSushiPreload(false));
    vi.advanceTimersByTime(PRELOAD_COVER_FALLBACK_MS - 1);
    expect(requested).toHaveLength(0);
  });

  it("封面一載完就開抓，必要的先發出去", () => {
    const { rerender } = renderHook(({ cover }) => useDinoSushiPreload(cover), { initialProps: { cover: false } });
    rerender({ cover: true });
    expect(requested).toEqual(ALL);
  });

  it("封面一直沒好：掛上後等滿上限也照樣開抓", () => {
    renderHook(() => useDinoSushiPreload(false));
    vi.advanceTimersByTime(PRELOAD_COVER_FALLBACK_MS);
    expect(requested).toEqual(ALL);
  });

  it("封面先載完再碰到上限：只抓一份", () => {
    const { rerender } = renderHook(({ cover }) => useDinoSushiPreload(cover), { initialProps: { cover: false } });
    rerender({ cover: true });
    vi.advanceTimersByTime(PRELOAD_COVER_FALLBACK_MS);
    expect(requested).toHaveLength(ALL.length);
  });

  it("開發模式 StrictMode 先卸載再掛：只抓一份，而且是掛著的那份", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(StrictMode, null, children);
    const { result } = renderHook(() => useDinoSushiPreload(true), { wrapper });
    expect(requested).toEqual(ALL);
    expect(result.current.current).not.toBeNull();
  });

  it("卸載後不再開始", () => {
    const { unmount, result } = renderHook(() => useDinoSushiPreload(false));
    unmount();
    vi.advanceTimersByTime(PRELOAD_COVER_FALLBACK_MS);
    expect(requested).toHaveLength(0);
    expect(result.current.current).toBeNull();
  });
});
