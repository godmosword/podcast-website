import type { GameKitGameId } from "../types";

/**
 * 各款遊戲啟動前要暖的程序生成 sheet。
 * 現役三款都是 SVG、DOM 或自己的畫布。方塊轉轉已下架，blocks-drop 那張 sheet 一併刪除。
 */
const GAME_PRELOAD_SHEETS: Record<GameKitGameId, readonly []> = {
  "block-drop": [],
  "candy-match": [],
  "dino-sushi": [],
  "orange-express": [],
};

/** 讓出主執行緒後預載。現在沒有 sheet 要畫，直接就緒。 */
export function preloadGameAssets(gameId: GameKitGameId): Promise<void> {
  if (GAME_PRELOAD_SHEETS[gameId].length > 0) {
    return Promise.reject(new Error(`未知的預載 sheet：${gameId}`));
  }
  return Promise.resolve();
}

export function isGameAssetsReady(gameId: GameKitGameId): boolean {
  return GAME_PRELOAD_SHEETS[gameId].length === 0;
}
