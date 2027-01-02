import Image from "next/image";
import type { Metadata } from "next";
import { pageSocialMetadata } from "@/lib/page-social-metadata";
import Link from "next/link";
import SiteFooter from "@/components/site/SiteFooter";
import { GameCardDemo } from "@/components/games/GameCardDemo";
import { HubSigns } from "@/components/games/HubSigns";
import { GamePlayIcon } from "@/components/games/GamePlayIcon";
import { GAMES, gameParentTip, type GameMeta } from "@/data/games";
import JsonLd from "@/components/site/JsonLd";
import { gameListJsonLd } from "@/lib/geo/json-ld";
import { getSiteUrl } from "@/lib/site-url";
import styles from "./page.module.css";

export const metadata: Metadata = {
  // 根 layout 的 template 是 `%s · 車車遊樂園`，這裡再寫「車車遊樂園」會輸出
  // 「車車遊樂園 · 車車遊樂園」。用導覽列同一個詞「遊樂園」。
  title: "遊樂園",
  description:
    "和故事裡的車車朋友一起玩小遊戲：繪本塗塗鴉、車車消消樂、多多壽司屋與小橘特快車，適合 3–7 歲親子。",
  alternates: { canonical: "/games" },
  ...pageSocialMetadata({
    title: "車車遊樂園 · 小遊戲",
    description: "黏土風親子小遊戲與繪本塗塗鴉，一起探索車車遊樂園。",
    url: `${getSiteUrl()}/games`,
    type: "website",
  }),
};

const GAME_TYPE_LABEL: Record<GameMeta["gameType"], string> = {
  match: "找一找",
  blocks: "堆疊挑戰",
  coloring: "塗顏色",
  cooking: "做壽司",
  driving: "開車",
};

/** 封面圓鈕用玩法圖示（GamePlayIcon），卡片不再印動作詞。 */
function playIcon(game: GameMeta, size: number) {
  return <GamePlayIcon gameType={game.gameType} size={size} />;
}

function GameCard({ game, eager }: { game: GameMeta; eager: boolean }) {
  const parentTip = gameParentTip(game);
  const ariaParts = [
    game.title,
    GAME_TYPE_LABEL[game.gameType],
    game.desc,
    ...game.controls,
    parentTip,
    "開始玩",
  ].filter(Boolean);

  return (
    <li className={styles.gridItem}>
      <Link
        href={game.href}
        className={`${styles.gameCard} scrollEnter press-squash`}
        aria-label={ariaParts.join("，")}
        style={{
          ["--card-accent" as string]: game.accent,
        }}
      >
        <div className={styles.thumb}>
          {(game.art.thumbnail ?? game.art.cover).endsWith(".svg") ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG 不走 next/image，避免優化器處理向量圖 */}
              <img
                src={game.art.thumbnail ?? game.art.cover}
                alt={game.art.alt}
                className={styles.thumbSvg}
                data-art="placeholder"
              />
            </>
          ) : (
            <Image
              src={game.art.thumbnail ?? game.art.cover}
              alt={game.art.alt}
              fill
              /* 每張卡同寬（<980 兩欄、≥980 一排四張），sizes 必須貼齊實際渲染寬度，否則會下載到過小的檔再放大。 */
              sizes="(max-width: 979px) calc(50vw - 24px), 240px"
              className={styles.thumbImage}
              style={{ objectPosition: game.art.position ?? "50% 50%" }}
              /* 首張 preload（LCP），其餘 eager 但不佔 preload 預算。
                 卡片本身由 .scrollEnter 淡入，圖若還在 lazy 佇列會再疊一層延遲。 */
              priority={eager}
              {...(eager ? {} : { loading: "eager" as const })}
            />
          )}
          {/* 一小段玩法示範：進到畫面播一次、播完回到封面；hover／focus 重播；減少動態不播 */}
          <GameCardDemo gameType={game.gameType} />
          {/* 封面只留玩法鈕：56px、依遊戲換圖示；首張卡輕微呼吸。副標與年齡不印在卡上。 */}
          <span
            className={`${styles.playFab}${game.art.fab === "top-end" ? ` ${styles.playFabTop}` : ""}${eager ? ` ${styles.playFabLead}` : ""}`}
            aria-hidden
          >
            {playIcon(game, 30)}
          </span>
        </div>
        <span className={styles.cardBody}>
          <span className={styles.cardTitleRow}>
            <span className={styles.cardTitle}>{game.title}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** 著色本第一站，接著消消樂、壽司屋、小橘特快車。手機兩欄兩列，桌面一排四張。 */
const HUB_STATION_ORDER: readonly GameMeta["slug"][] = [
  "coloring-book",
  "candy-match",
  "dino-sushi",
  "orange-express",
];

const ORDERED_GAMES: GameMeta[] = HUB_STATION_ORDER.map((slug) => {
  const game = GAMES.find((entry) => entry.slug === slug);
  if (!game) throw new Error(`missing hub station: ${slug}`);
  return game;
});

export default function GamesHubPage() {
  return (
    <main className={styles.main} aria-label="車車遊樂園小遊戲">
      <JsonLd data={gameListJsonLd(ORDERED_GAMES)} />
      <header className={styles.hero}>
        <h1 className="sr-only">車車遊樂園</h1>
        {/* picture 依 viewport 只下載一張 hero，避免 mobile 先抓 desktop 再被 CSS 換圖 */}
        <picture className={styles.heroPicture}>
          <source
            media="(max-width: 640px)"
            type="image/avif"
            srcSet="/games/v2/hub/hero-mobile.avif"
          />
          <source
            media="(max-width: 640px)"
            type="image/webp"
            srcSet="/games/v2/hub/hero-mobile.webp"
          />
          <source type="image/avif" srcSet="/games/v2/hub/hero-desktop.avif" />
          <img
            src="/games/v2/hub/hero-desktop.webp"
            alt="黏土車車在遊樂園入口與摩天輪旁準備開始遊戲"
            width={1672}
            height={941}
            fetchPriority="high"
            decoding="async"
            className={styles.heroImage}
          />
        </picture>
        <HubSigns />
      </header>

      <ul className={styles.cardGrid} aria-label="小遊戲">
        {ORDERED_GAMES.map((game, index) => (
          <GameCard key={game.slug} game={game} eager={index === 0} />
        ))}
      </ul>
      <SiteFooter layout="home" />
    </main>
  );
}
