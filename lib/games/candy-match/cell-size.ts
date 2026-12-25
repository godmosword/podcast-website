/** 棋盤格間距（px）。收成 3，讓 390 寬的 6 欄能到 56px。 */
export const CANDY_MATCH_CELL_GAP = 3;

/** 棋盤外框內距（px） */
export const CANDY_MATCH_BOARD_PADDING = 2;

/** 格子是按鈕：觸控下限 48px；寬螢幕上限 80px。不夠寬或高就讓整頁捲動。 */
export const CANDY_MATCH_CELL_MIN = 48;
/**
 * 手機橫放最矮的畫面（320 高，或 Safari 工具列還在時約 340 高）放不下六列 48px，
 * 棋盤被切掉比格子小一點更難玩，所以只在可見高不到 375 時放到 40px；375 起仍是 48px。
 */
export const CANDY_MATCH_CELL_MIN_PHONE_LANDSCAPE = 40;
const CANDY_MATCH_SHORT_LANDSCAPE_HEIGHT = 375;
const CANDY_MATCH_CELL_MAX = 80;

/** 這個畫面的格子下限：七、八列的棋盤不為了少捲而縮到 48px 以下，除非畫面真的很矮。 */
export function candyMatchCellMin(phoneLandscape: boolean, viewportHeight: number): number {
  return phoneLandscape && viewportHeight < CANDY_MATCH_SHORT_LANDSCAPE_HEIGHT
    ? CANDY_MATCH_CELL_MIN_PHONE_LANDSCAPE
    : CANDY_MATCH_CELL_MIN;
}

function fit(available: number, count: number): number {
  return Math.floor(
    (available - 2 * CANDY_MATCH_BOARD_PADDING - (count - 1) * CANDY_MATCH_CELL_GAP) / count,
  );
}

/**
 * 依可用寬（與可選的可用高）計算每格像素，夾在 48–80（下限可由手機橫放放寬）。
 * 寬或高不夠時先縮格子；縮到下限仍放不下就讓整頁捲動，不裁切也不再縮。
 */
export function candyMatchCellPx(
  availableWidth: number,
  cols: number,
  availableHeight?: number,
  rows?: number,
  min: number = CANDY_MATCH_CELL_MIN,
): number {
  const byWidth = fit(availableWidth, cols);
  const byHeight =
    availableHeight != null && rows != null && availableHeight > 0 ? fit(availableHeight, rows) : byWidth;
  return Math.max(min, Math.min(CANDY_MATCH_CELL_MAX, byWidth, byHeight));
}

/** 棋盤外框總高（含 gap 與 padding）。 */
export function candyMatchBoardOuterHeight(cellPx: number, rows: number): number {
  return candyMatchBoardOuterWidth(cellPx, rows);
}

/** 棋盤外框總寬（含 gap 與 padding）。 */
export function candyMatchBoardOuterWidth(cellPx: number, cols: number): number {
  return cols * cellPx + (cols - 1) * CANDY_MATCH_CELL_GAP + 2 * CANDY_MATCH_BOARD_PADDING;
}

/** 相鄰兩格中心距（格寬 + gap），給 swap／fall 的 translate 用。 */
export function candyMatchCellStep(cellPx: number): number {
  return cellPx + CANDY_MATCH_CELL_GAP;
}

/** 從 from 格走到 to 格的像素位移（僅相鄰時有意義）。 */
export function candyMatchSwapOffset(
  from: number,
  to: number,
  cols: number,
  cellPx: number,
): { dx: number; dy: number } {
  const step = candyMatchCellStep(cellPx);
  const dc = (to % cols) - (from % cols);
  const dr = Math.floor(to / cols) - Math.floor(from / cols);
  return { dx: dc * step, dy: dr * step };
}
