import type { Hotspot } from "@/data/universe";
import { GamePlayIcon } from "@/components/games/GamePlayIcon";
import Icon from "@/components/ui/Icon";

/**
 * 探索點圖示（島上標牌與島嶼 sheet 共用）。
 * 小遊戲用玩法圖示：手機直式標牌沒有字，不識字的孩子只能靠圖認。
 * 連結熱點多半是站內頁；只有離站（http 開頭）才用「外部連結」圖示。
 */
export default function HotspotIcon({
  action,
  size,
}: {
  action: Hotspot["action"];
  size: number;
}) {
  if (action.type === "locked") return "·";
  if (action.type === "story") return <Icon name="star" size={size} />;
  if (action.gameType) return <GamePlayIcon gameType={action.gameType} size={size} />;
  return (
    <Icon
      name={/^https?:/.test(action.href) ? "external" : "chevron-right"}
      size={size}
    />
  );
}
