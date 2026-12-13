import { describe, expect, it } from "vitest";
import { clockDurationSeconds } from "./clock-duration";

describe("clockDurationSeconds", () => {
  it("讀分:秒與時:分:秒", () => {
    expect(clockDurationSeconds("9:38")).toBe(9 * 60 + 38);
    expect(clockDurationSeconds("90:00")).toBe(90 * 60);
    expect(clockDurationSeconds("1:02:03")).toBe(3600 + 120 + 3);
  });

  it("壞格式回 0", () => {
    expect(clockDurationSeconds(undefined)).toBe(0);
    expect(clockDurationSeconds("")).toBe(0);
    expect(clockDurationSeconds("bad")).toBe(0);
    expect(clockDurationSeconds("1:60")).toBe(0);
    expect(clockDurationSeconds("0:00")).toBe(0);
  });
});
