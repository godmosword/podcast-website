import Link from "next/link";
import { GAMES, type GameMeta } from "@/data/games";
import styles from "./HubSigns.module.css";

/** 海報上四塊招牌的順序，跟遊樂園卡片一樣：著色、消消樂、壽司、小橘。 */
const SIGN_SLUGS = ["coloring-book", "candy-match", "dino-sushi", "orange-express"] as const;

function gameFor(slug: (typeof SIGN_SLUGS)[number]): GameMeta {
  const game = GAMES.find((entry) => entry.slug === slug);
  if (!game) throw new Error(`missing hub sign: ${slug}`);
  return game;
}

/**
 * 蓋在大海報四塊招牌上的透明熱區。圖本身不改，只加可聚焦的連結。
 */
export function HubSigns() {
  return (
    <div className={styles.signs} data-testid="hub-signs">
      {SIGN_SLUGS.map((slug) => {
        const game = gameFor(slug);
        return (
          <Link
            key={slug}
            href={game.href}
            className={styles.sign}
            data-sign={slug}
            aria-label={game.title}
          />
        );
      })}
    </div>
  );
}
