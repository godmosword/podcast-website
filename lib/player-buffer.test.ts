import { describe, expect, it } from "vitest";
import {
  MEDIA_HAVE_FUTURE_DATA,
  playbackHasFutureData,
  shouldHoldAudioBusyOnPlayRequest,
  shouldMarkBusyOnStalled,
} from "./player-buffer";

describe("插圖重試時音檔已在播", () => {
  it("緩衝夠且沒有暫停，重新嘗試不該再進入載入中", () => {
    expect(
      shouldHoldAudioBusyOnPlayRequest({
        paused: false,
        readyState: MEDIA_HAVE_FUTURE_DATA,
      }),
    ).toBe(false);
    expect(
      shouldHoldAudioBusyOnPlayRequest({
        paused: false,
        readyState: MEDIA_HAVE_FUTURE_DATA + 1,
      }),
    ).toBe(false);
  });

  it("暫停或還沒有下一幀的資料，才保持載入中", () => {
    expect(
      shouldHoldAudioBusyOnPlayRequest({
        paused: true,
        readyState: MEDIA_HAVE_FUTURE_DATA,
      }),
    ).toBe(true);
    expect(
      shouldHoldAudioBusyOnPlayRequest({
        paused: false,
        readyState: MEDIA_HAVE_FUTURE_DATA - 1,
      }),
    ).toBe(true);
  });
});

describe("下載暫停但播放還能繼續", () => {
  it("stalled 且緩衝夠時不顯示載入提示", () => {
    expect(
      shouldMarkBusyOnStalled({
        wantsPlay: true,
        paused: false,
        readyState: MEDIA_HAVE_FUTURE_DATA,
      }),
    ).toBe(false);
  });

  it("stalled 而且緩衝不夠，播放中才標成載入中", () => {
    expect(
      shouldMarkBusyOnStalled({
        wantsPlay: true,
        paused: false,
        readyState: MEDIA_HAVE_FUTURE_DATA - 1,
      }),
    ).toBe(true);
    expect(
      shouldMarkBusyOnStalled({
        wantsPlay: false,
        paused: false,
        readyState: 0,
      }),
    ).toBe(false);
    expect(
      shouldMarkBusyOnStalled({
        wantsPlay: true,
        paused: true,
        readyState: 0,
      }),
    ).toBe(false);
  });

  it("HAVE_FUTURE_DATA 以上算還能播", () => {
    expect(playbackHasFutureData(MEDIA_HAVE_FUTURE_DATA)).toBe(true);
    expect(playbackHasFutureData(2)).toBe(false);
  });
});
