"use client";

import { GameTitlePoster } from "@/components/games/GameTitlePoster";
import styles from "@/components/games/orange-express.module.css";
import GameHost from "@/lib/gamekit/host/GameHost";
import { orangeExpressAdapter } from "@/lib/gamekit/games/orange-express/adapter";
import { GAMES } from "@/data/games";

const META = GAMES.find((game) => game.slug === "orange-express");

export default function OrangeExpressGameHost() {
  return (
    <GameHost
      adapter={orangeExpressAdapter}
      title="小橘特快車"
      poster={
        <GameTitlePoster
          gameId="orange-express"
          classes={{
            screen: styles.screen,
            stage: styles.titleHero,
            cover: styles.titleHeroImage,
            panel: styles.titleActions,
          }}
        />
      }
      tutorial={META?.tutorial ?? []}
    />
  );
}
