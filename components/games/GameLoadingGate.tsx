"use client";

import type { ReactNode } from "react";
import type { GameKitGameId } from "@/lib/gamekit/types";
import { useGameAssetPreload } from "@/hooks/useGameAssetPreload";
import { isGameAssetsReady } from "@/lib/gamekit/runtime/preload";
import { GAMES } from "@/data/games";
import { GameLoadOverlay } from "@/components/games/GameLoadOverlay";
import styles from "./GameLoadingGate.module.css";

const LABELS: Record<GameKitGameId, string> = {
  "block-drop": "方塊轉轉",
  "candy-match": "車車消消樂",
  "dino-sushi": "多多壽司屋",
  "orange-express": "小橘特快車",
};

type GameLoadingGateProps = {
  gameId: GameKitGameId;
  children: ReactNode;
  /** 按需預載程序生成的遊戲資產。 */
  manualStart?: boolean;
};

export function GameLoadingGate({
  gameId,
  children,
  manualStart = false,
}: GameLoadingGateProps) {
  const { ready, phase, start, retry } = useGameAssetPreload(gameId, {
    manualStart,
  });
  // 沒有要預載的圖表時，標題畫面就是第一屏。不要等瀏覽器 effect 才把封面放進 HTML。
  const showGame = ready || (!manualStart && isGameAssetsReady(gameId));
  const title =
    LABELS[gameId] ??
    GAMES.find((game) => game.slug === gameId)?.title ??
    "小遊戲";
  const game = GAMES.find((item) => item.slug === gameId);

  if (!showGame) {
    return (
      <div className={styles.wrap}>
        <GameLoadOverlay
          phase={phase}
          title={
            phase === "idle"
              ? `準備 ${title}`
              : `正在載入${title}…`
          }
          hint={
            phase === "idle"
              ? "點下方按鈕開始載入遊戲資源與音效"
              : "載入遊戲資源與音效，請稍候"
          }
          onStart={manualStart ? start : undefined}
          onRetry={retry}
          staticLayout
          artSrc={game?.art.cover.endsWith(".svg") ? undefined : game?.art.cover}
          artAlt={game?.art.alt}
        />
      </div>
    );
  }

  return <>{children}</>;
}
