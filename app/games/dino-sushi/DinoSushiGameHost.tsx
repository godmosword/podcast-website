"use client";

import { GameTitlePoster } from "@/components/games/GameTitlePoster";
import styles from "@/components/games/DinoSushiView.module.css";
import GameHost from "@/lib/gamekit/host/GameHost";
import { dinoSushiAdapter } from "@/lib/gamekit/games/dino-sushi/adapter";
import { GAMES } from "@/data/games";

const DINO_SUSHI_META = GAMES.find((g) => g.slug === "dino-sushi");

export default function DinoSushiGameHost() {
  return (
    <GameHost
      adapter={dinoSushiAdapter}
      title="多多壽司屋"
      poster={
        <GameTitlePoster
          gameId="dino-sushi"
          classes={{
            surface: styles.surface,
            screen: styles.titleScreen,
            stage: styles.titleStage,
            cover: styles.titleCover,
            panel: styles.titlePanel,
          }}
        />
      }
      tutorial={DINO_SUSHI_META?.tutorial ?? []}
    />
  );
}
