import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cancelPlaybackUnlessAt,
  cancelStartedPlayback,
  hasStartedPlayback,
  startPlayback,
  takeStartedPlayback,
} from "./started-playback";

class FakeAudio {
  src: string;
  preload = "";
  paused = true;
  currentTime = 0;
  play = vi.fn(async () => {
    this.paused = false;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  removeAttribute = vi.fn();
  load = vi.fn();

  constructor(src: string) {
    this.src = src;
  }
}

const EP18 = { slug: "ep-18", src: "/stories/ep-18/audio.mp3", source: "story_page" } as const;

describe("started playback handoff", () => {
  afterEach(() => {
    cancelStartedPlayback();
    vi.unstubAllGlobals();
  });

  it("在 click 路徑啟播並由相同故事的播放器接管", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    await startPlayback(EP18);
    expect(hasStartedPlayback("ep-18")).toBe(true);

    const playback = takeStartedPlayback("ep-18")!;
    const audio = playback.audio as unknown as FakeAudio;
    expect(playback.source).toBe("story_page");
    expect(audio).toBeInstanceOf(FakeAudio);
    expect(audio.preload).toBe("auto");
    expect(audio.play).toHaveBeenCalledOnce();
    expect(audio.paused).toBe(false);
    expect(hasStartedPlayback("ep-18")).toBe(false);
    expect(takeStartedPlayback("ep-18")).toBeNull();
  });

  it("不把音訊交給錯誤故事", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    await startPlayback(EP18);
    expect(hasStartedPlayback("ep-17")).toBe(false);
    expect(takeStartedPlayback("ep-17")).toBeNull();
    expect(takeStartedPlayback("ep-18")).not.toBeNull();
  });

  it("接著聽：從上次的秒數起播", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    await startPlayback({ ...EP18, startAt: 42 });
    expect(takeStartedPlayback("ep-18")!.audio.currentTime).toBe(42);
  });

  it("沒走到播放頁就停掉；已經在播放頁則留給播放器", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal("window", { location: { pathname: "/story/ep-18/play" } });
    await startPlayback(EP18);
    cancelPlaybackUnlessAt("/story/ep-18/play");
    expect(hasStartedPlayback("ep-18")).toBe(true);

    vi.stubGlobal("window", { location: { pathname: "/stories" } });
    cancelPlaybackUnlessAt("/story/ep-18/play");
    expect(hasStartedPlayback("ep-18")).toBe(false);
  });
});
