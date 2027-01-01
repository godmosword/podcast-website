"use client";

import { GameTitlePoster } from "@/components/games/GameTitlePoster";
import styles from "@/components/games/CandyMatchView.module.css";
import GameHost from "@/lib/gamekit/host/GameHost";
import { candyMatchAdapter } from "@/lib/gamekit/games/candy-match/adapter";
import { CANDY_MATCH_LEVELS } from "@/lib/games/candy-match/levels";
import { GAMES } from "@/data/games";

const CANDY_MATCH_META = GAMES.find((g) => g.slug === "candy-match");
/** 標題卡面的漸層是 inline style（隨關卡換色），標題固定用第 1 關的顏色。 */
const [FIRST_LEVEL] = CANDY_MATCH_LEVELS;
const POSTER_SURFACE = {
  background: `linear-gradient(160deg, ${FIRST_LEVEL!.themeA} 0%, ${FIRST_LEVEL!.themeB} 100%)`,
};

export default function CandyMatchGameHost() {
  return (
    <GameHost
      adapter={candyMatchAdapter}
      title="車車消消樂"
      poster={
        <GameTitlePoster
          gameId="candy-match"
          classes={{
            surface: styles.surface,
            screen: styles.titleScreen,
            stage: styles.titleArt,
            cover: styles.titleArtImg,
            panel: styles.titlePanel,
          }}
          surfaceStyle={POSTER_SURFACE}
        />
      }
      tutorial={CANDY_MATCH_META?.tutorial ?? []}
    />
  );
}
