import type { CSSProperties } from "react";
import { GameTitleCover } from "@/components/games/GameTitleCover";
import type { TitleCoverGameId } from "@/lib/games/cover-image";
import styles from "./GameTitlePoster.module.css";

type Props = {
  gameId: TitleCoverGameId;
  /** 各遊戲標題畫面自己的 class：封面盒在每種螢幕的尺寸都由它決定，這裡不另寫一份。 */
  classes: {
    /** 卡面；小橘沒有這一層。 */
    surface?: string;
    screen: string;
    stage: string;
    cover: string;
    /** 封面旁邊（或下面）放文字與「開始」的那一塊；它的留白也會影響封面寬度。 */
    panel: string;
  };
  surfaceStyle?: CSSProperties;
};

/**
 * 遊戲還沒準備好時的畫面：跟標題同一張封面，加三顆跳動的點。
 * 伺服器 HTML 就有，慢速連線時不會先看到一整塊空白。
 * 刻意不是按鈕：這時按了不會有反應。
 */
export function GameTitlePoster({ gameId, classes, surfaceStyle }: Props) {
  const root = {
    "data-screen": "title",
    "data-play-hints": "off",
    "data-testid": "game-title-poster",
  } as const;
  const body = (
    <>
      <div className={`${classes.stage} ${styles.stage}`} aria-hidden>
        <GameTitleCover gameId={gameId} className={classes.cover} />
      </div>
      <div className={`${classes.panel} ${styles.panel}`} role="status">
        <span className={styles.dots} aria-hidden>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.label}>遊戲準備中</span>
      </div>
    </>
  );
  if (!classes.surface) {
    return (
      <div className={classes.screen} {...root}>
        {body}
      </div>
    );
  }
  return (
    <div className={classes.surface} style={surfaceStyle} {...root}>
      <div className={classes.screen}>{body}</div>
    </div>
  );
}
