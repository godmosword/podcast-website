"use client";

import { useEffect, useRef } from "react";
import { InputManager } from "@/lib/gamekit/runtime/input";
import type { GameAction } from "@/lib/gamekit/types";

export type GameInputSnapshot = {
  isHeld: (action: GameAction) => boolean;
  wasPressed: (action: GameAction) => boolean;
  wasReleased: (action: GameAction) => boolean;
};

/**
 * 鍵盤 + Gamepad 轉成統一 GameAction，每幀回報一次。
 * 只有「有鍵按著」或「接著手把」時才輪詢；平板與手機上玩的時候完全不排幀。
 * 觸控仍由各遊戲 UI 自行處理。
 */
export function useGameInput(
  onFrame: (input: GameInputSnapshot) => void,
  enabled = true,
) {
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    if (!enabled) return;
    const input = new InputManager();
    input.attach();

    let raf: number | null = null;
    const schedule = () => {
      raf ??= requestAnimationFrame(tick);
    };
    const tick = () => {
      raf = null;
      input.poll();
      onFrameRef.current({
        isHeld: (a) => input.isHeld(a),
        wasPressed: (a) => input.wasPressed(a),
        wasReleased: (a) => input.wasReleased(a),
      });
      // 事件（keydown/inject）在兩幀之間累積，必須先讓回呼讀到再清除，
      // 否則鍵盤的 wasPressed 永遠不會成立。
      input.clearFrame();
      if (input.needsPolling()) schedule();
    };

    // 手把沒有按鍵事件，只能輪詢；接上之前不必跑。
    const wakeEvents = ["keydown", "keyup", "gamepadconnected"] as const;
    wakeEvents.forEach((type) => window.addEventListener(type, schedule));
    if (input.needsPolling()) schedule();

    return () => {
      wakeEvents.forEach((type) => window.removeEventListener(type, schedule));
      if (raf !== null) cancelAnimationFrame(raf);
      input.detach();
    };
  }, [enabled]);
}
