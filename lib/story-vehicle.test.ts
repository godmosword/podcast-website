import { describe, expect, test } from "vitest";
import { FALLBACK_VEHICLE, isFallbackVehicle } from "./story-vehicle";

describe("isFallbackVehicle", () => {
  test("資料預設值「其他」與空值都算 fallback", () => {
    expect(isFallbackVehicle(FALLBACK_VEHICLE)).toBe(true);
    expect(isFallbackVehicle("其他")).toBe(true);
    expect(isFallbackVehicle("")).toBe(true);
    expect(isFallbackVehicle(null)).toBe(true);
    expect(isFallbackVehicle(undefined)).toBe(true);
  });

  test("真的車種不算", () => {
    expect(isFallbackVehicle("消防車")).toBe(false);
    expect(isFallbackVehicle("恐龍車")).toBe(false);
  });
});
