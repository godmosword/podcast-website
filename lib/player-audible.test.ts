import { describe, expect, it, vi } from "vitest";
import { applyUserPlayAudible } from "./player-audible";

describe("applyUserPlayAudible", () => {
  it("按下播放時取消靜音，音效若關著會一併打開", () => {
    const el = { muted: true, volume: 0 };
    const enableSfx = vi.fn();
    applyUserPlayAudible(el, false, enableSfx);
    expect(enableSfx).toHaveBeenCalledExactlyOnceWith(true);
    expect(el.muted).toBe(false);
    expect(el.volume).toBe(1);
  });

  it("音效本來就開著時，只確保有聲、不重複寫偏好", () => {
    const el = { muted: false, volume: 0.4 };
    const enableSfx = vi.fn();
    applyUserPlayAudible(el, true, enableSfx);
    expect(enableSfx).not.toHaveBeenCalled();
    expect(el.muted).toBe(false);
    expect(el.volume).toBe(0.4);
  });
});
