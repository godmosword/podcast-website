import { describe, expect, it } from "vitest";
import { GameKitAudioBus } from "@/lib/gamekit/runtime/audio";
import { FIXED_DT } from "@/lib/gamekit/runtime/constants";
import { GameLoop } from "@/lib/gamekit/runtime/loop";

describe("gamekit runtime", () => {
  it("FIXED_DT 錨定 120Hz", () => {
    expect(FIXED_DT).toBeCloseTo(1 / 120, 5);
  });

  it("GameLoop 初始為未執行", () => {
    const loop = new GameLoop();
    expect(loop.isRunning).toBe(false);
    loop.stop();
    expect(loop.isRunning).toBe(false);
  });

  it("GameKitAudioBus 暴露合理預設音量", () => {
    const volume = new GameKitAudioBus().volume;
    expect(volume.musicVolume).toBeGreaterThan(0);
    expect(volume.musicVolume).toBeLessThan(volume.sfxVolume);
  });
});
