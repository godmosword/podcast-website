import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(path, "utf8");
}

describe("game logic regressions", () => {
  it("繽紛消消樂走 gamekit 回報、無失敗用語、有自動提示與溫柔重試", () => {
    // 局內流程拆到 useCandyMatchPlay、結算拆到 CandyMatchResult，三者一起檢查
    const view = [
      "components/games/CandyMatchView.tsx",
      "components/games/useCandyMatchPlay.ts",
      "components/games/CandyMatchResult.tsx",
    ]
      .map(source)
      .join("\n");
    const adapter = source("lib/gamekit/games/candy-match/adapter.ts");

    expect(adapter).toContain('gameId: "candy-match"');
    expect(adapter).toContain("onSession");
    // 輕鬆模式閒置先文字提示、較長閒置才亮交換對
    expect(view).toContain("HINT_SOFT_MS = 5_000");
    expect(view).toContain("HINT_SHOW_MS = 9_000");
    expect(view).toContain("再試一次！");
    // K-7：連擊／特別糖不再出文字 toast，改整盤車車跳一下（角色動作）
    expect(view).not.toContain("掃把出發！");
    expect(view).not.toContain("彩虹全收！");
    expect(view).toContain("setCheer(true)");
    expect(view).not.toContain("失敗");
    expect(view).not.toContain("Game Over");
    expect(view).not.toContain("你輸了");
  });

  it("遊戲頁維持既有 shell、安全距離與返回動線", () => {
    const shell = source("components/games/GamePageShell.module.css");
    const pageShell = source("components/games/GamePageShell.tsx");

    expect(shell).toContain("var(--safe-top)");
    expect(shell).toContain("min-height: calc(52px + var(--main-pad-top) + var(--edge-ramp))");
    expect(pageShell.indexOf('id="game-play"')).toBeGreaterThan(-1);
    expect(pageShell).not.toContain("<GameIntro");
  });

  it("GameHost 工具列無條件渲染且透過 shell slot 顯示", () => {
    const host = source("lib/gamekit/host/GameHost.tsx");
    const rowIndex = host.indexOf("hostStyles.toolbarRow");
    const toolbarIndex = host.indexOf("<GameChromeToolbar");

    expect(toolbarIndex).toBeGreaterThan(rowIndex);
    expect(host).not.toContain("{(title || best != null) && (");
    expect(host).toContain("createPortal");
    expect(host).toContain("useGamePlayChromeSlot");
  });

  it("遊戲頁抬頭含 chrome slot 與 ThemeToggle", () => {
    const slot = source("components/games/GamePlayChromeSlot.tsx");
    const shell = source("components/games/GamePageShell.tsx");

    expect(slot).toContain("ThemeToggle");
    expect(slot).toContain("GamePlayChromeProvider");
    expect(shell).toContain("GamePlayHeader");
  });
});
