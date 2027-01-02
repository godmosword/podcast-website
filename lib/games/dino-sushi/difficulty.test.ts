import { describe, expect, it } from "vitest";
import {
  BASE_IDLE_HINT_MS,
  idleHintMs,
  teachesFirstOrder,
  TIER_SIZES,
} from "./difficulty";
import { ORDER_SIZES } from "./orders";

describe("難度檔位（不加選單）", () => {
  it("三檔料數：一般檔就是原本的 1、1、2、2、3；每檔都是 5 單、由少到多", () => {
    expect(TIER_SIZES.normal).toEqual(ORDER_SIZES);
    expect(TIER_SIZES.easy).toEqual([1, 1, 1, 2, 2]);
    expect(TIER_SIZES.advanced).toEqual([2, 2, 3, 3, 3]);
    for (const sizes of Object.values(TIER_SIZES)) {
      expect(sizes).toHaveLength(5);
      expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
      for (const n of sizes) expect(n).toBeGreaterThanOrEqual(1);
      for (const n of sizes) expect(n).toBeLessThanOrEqual(3);
    }
  });

  it("進階：閒置提示等 7 秒、不出首單教學手指；其他檔照舊", () => {
    expect(idleHintMs("advanced")).toBe(7000);
    expect(BASE_IDLE_HINT_MS).toBe(4500);
    expect(idleHintMs("normal")).toBe(BASE_IDLE_HINT_MS);
    expect(idleHintMs("easy")).toBe(BASE_IDLE_HINT_MS);
    expect(teachesFirstOrder("advanced")).toBe(false);
    expect(teachesFirstOrder("normal")).toBe(true);
    expect(teachesFirstOrder("easy")).toBe(true);
  });
});
