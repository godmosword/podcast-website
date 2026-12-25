import { describe, expect, it } from "vitest";
import {
  CANDY_MATCH_BOARD_PADDING,
  CANDY_MATCH_CELL_GAP,
  CANDY_MATCH_CELL_MIN,
  CANDY_MATCH_CELL_MIN_PHONE_LANDSCAPE,
  candyMatchBoardOuterHeight,
  candyMatchBoardOuterWidth,
  candyMatchCellMin,
  candyMatchCellPx,
  candyMatchCellStep,
  candyMatchSwapOffset,
} from "./cell-size";

describe("candyMatchCellPx", () => {
  it("6 欄可用寬對上 56／51；算不滿 48 時停在 48，外框可以超出、改由整頁捲動", () => {
    expect(CANDY_MATCH_CELL_GAP).toBe(3);
    expect(CANDY_MATCH_BOARD_PADDING).toBe(2);
    expect(candyMatchCellPx(358, 6)).toBe(56);
    expect(candyMatchBoardOuterWidth(56, 6)).toBeLessThanOrEqual(358);
    expect(candyMatchCellPx(328, 6)).toBe(51);
    expect(candyMatchBoardOuterWidth(51, 6)).toBeLessThanOrEqual(328);
    expect(candyMatchCellPx(288, 6)).toBe(48);
    expect(candyMatchBoardOuterWidth(48, 6)).toBe(307);
  });

  it("寬螢幕 6 欄上限 80，算不滿 48 時停在 48", () => {
    expect(candyMatchCellPx(2000, 6)).toBe(80);
    expect(candyMatchCellPx(200, 6)).toBe(48);
  });

  it("可用高較小時以高度為準，但不低於 48（改由整頁捲動）", () => {
    // 6×8：寬 800 可到 80，高 500 只能 59
    expect(candyMatchCellPx(800, 6, 500, 8)).toBe(59);
    expect(candyMatchBoardOuterHeight(59, 8)).toBeLessThanOrEqual(500);
    expect(candyMatchCellPx(800, 6, 200, 8)).toBe(48);
    // 320 寬手機：六欄算下來 46，停在 48，外寬 307
    expect(candyMatchCellPx(296, 6, 1000, 8)).toBe(48);
    expect(candyMatchBoardOuterWidth(48, 6)).toBe(307);
    expect(candyMatchBoardOuterHeight(48, 8)).toBe(409);
  });

  it("手機橫放的下限放寬到 40：六列在 320 高整盤放得下；放得下 48 時不縮", () => {
    const min = CANDY_MATCH_CELL_MIN_PHONE_LANDSCAPE;
    expect(CANDY_MATCH_CELL_MIN).toBe(48);
    expect(min).toBe(40);
    // 320 高扣掉抬頭 56 與底部 4
    expect(candyMatchCellPx(300, 6, 260, 6, min)).toBe(40);
    expect(candyMatchBoardOuterHeight(40, 6)).toBeLessThanOrEqual(260);
    expect(candyMatchCellPx(400, 6, 315, 6, min)).toBeGreaterThanOrEqual(48);
    expect(candyMatchCellPx(300, 6, 260, 8, min)).toBe(40);
    // 沒給下限就是原本的 48
    expect(candyMatchCellPx(300, 6, 260, 6)).toBe(48);
  });
});

describe("candyMatchCellMin", () => {
  it("只有手機橫放、可見高不到 375 才放寬到 40；其他一律 48", () => {
    expect(candyMatchCellMin(true, 320)).toBe(40);
    expect(candyMatchCellMin(true, 340)).toBe(40);
    expect(candyMatchCellMin(true, 374)).toBe(40);
    expect(candyMatchCellMin(true, 375)).toBe(48);
    expect(candyMatchCellMin(true, 430)).toBe(48);
    expect(candyMatchCellMin(false, 320)).toBe(48);
  });
});

describe("candyMatchSwapOffset", () => {
  it("相鄰格位移等於 cell + gap", () => {
    expect(candyMatchCellStep(48)).toBe(51);
    expect(candyMatchSwapOffset(0, 1, 3, 48)).toEqual({ dx: 51, dy: 0 });
    expect(candyMatchSwapOffset(0, 3, 3, 48)).toEqual({ dx: 0, dy: 51 });
  });
});
