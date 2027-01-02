"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  catalogEpisodeLabel,
  type CatalogEpisodeOption,
} from "@/lib/characters/character-catalog";
import { fill, localePath } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { playSfx } from "@/lib/sfx";
import Icon from "@/components/ui/Icon";
import styles from "./CharacterCard.module.css";

type CharacterEpisodeSelectProps = {
  characterName: string;
  episodes: CatalogEpisodeOption[];
};

export default function CharacterEpisodeSelect({
  characterName,
  episodes,
}: CharacterEpisodeSelectProps) {
  const { locale, dict } = useI18n();
  const t = dict.characters;
  const router = useRouter();

  if (episodes.length === 0) return null;

  // 只出場一集：直接連過去，不讓孩子點開只有一個選項的下拉。
  if (episodes.length === 1) {
    const [episode] = episodes;
    const label = catalogEpisodeLabel(episode, dict);
    return (
      <div className={styles.episodeSelect}>
        <Link
          href={localePath(locale, `/story/${episode.slug}`)}
          className={`${styles.episodeSelectControl} ${styles.episodeLink}`}
          aria-label={fill(t.listenOneLabel, { episode: label, name: characterName })}
          title={label}
          onClick={() => playSfx("tap")}
        >
          <span className={styles.episodeLabel}>{fill(t.listenOne, { ep: episode.ep })}</span>
          <span className={styles.episodeSelectArrow} aria-hidden>
            <Icon name="chevron-right" size={16} />
          </span>
        </Link>
      </div>
    );
  }

  return (
    <label className={styles.episodeSelect}>
      <span className={styles.episodeSelectWrap}>
        <select
          className={`${styles.episodeSelectControl} ${locale === "en" ? styles.brandFont : ""}`.trim()}
          defaultValue=""
          aria-label={fill(t.storiesLabel, { name: characterName })}
          onChange={(event) => {
            const slug = event.target.value;
            if (!slug) return;
            playSfx("tap");
            router.push(localePath(locale, `/story/${slug}`));
            event.target.value = "";
          }}
        >
          <option value="" disabled>
            {t.stories}
          </option>
          {episodes.map((episode) => (
            <option key={episode.slug} value={episode.slug}>
              {catalogEpisodeLabel(episode, dict)}
            </option>
          ))}
        </select>
        <span className={styles.episodeSelectArrow} aria-hidden>
          <Icon name="chevron-down" size={16} />
        </span>
      </span>
    </label>
  );
}
