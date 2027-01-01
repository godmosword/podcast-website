import { gameBySlug } from "@/data/games";

export type TitleCoverGameId = "candy-match" | "dino-sushi" | "orange-express";

/**
 * 標題封面的圖檔與尺寸。標題畫面與它出現前的 poster 共用這一份：
 * 兩邊的 sizes 只要差一點，瀏覽器就會挑不同檔案，同一張封面下載兩次。
 */
const COVER_SIZES: Record<TitleCoverGameId, string> = {
  "candy-match": "(max-width: 799px) calc(100vw - 64px), 55vw",
  "dino-sushi": "(max-width: 799px) calc(100vw - 64px), 55vw",
  "orange-express": "(min-width: 720px) 420px, calc(100vw - 32px)",
};

export function titleCover(gameId: TitleCoverGameId): { src: string; sizes: string } {
  return { src: gameBySlug(gameId).art.cover, sizes: COVER_SIZES[gameId] };
}
