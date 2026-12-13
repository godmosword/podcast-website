import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

describe("GameLoadingGate", () => {
  it("沒有預載圖表時，伺服器就輸出遊戲本體", async () => {
    const { GameLoadingGate } = await import("./GameLoadingGate");
    const html = renderToStaticMarkup(
      <GameLoadingGate gameId="candy-match">
        <p>遊戲本體</p>
      </GameLoadingGate>,
    );
    expect(html).toContain("遊戲本體");
    expect(html).not.toContain("正在載入");
  });
});
