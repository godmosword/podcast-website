import Image from "next/image";
import { titleCover, type TitleCoverGameId } from "@/lib/games/cover-image";

type Props = {
  gameId: TitleCoverGameId;
  className?: string;
  /** 載完或壞掉都會叫一次。 */
  onSettled?: () => void;
};

/** 標題最大的那張封面。標題畫面與 poster 都用它，切換時才是同一張圖。 */
export function GameTitleCover({ gameId, className, onSettled }: Props) {
  return (
    <Image
      {...titleCover(gameId)}
      alt=""
      fill
      loading="eager"
      fetchPriority="high"
      className={className}
      onLoad={onSettled}
      onError={onSettled}
    />
  );
}
