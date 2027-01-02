import { markedImage } from "@/lib/marked-image";
import Image from "next/image";
import type { Character } from "@/data/characters";
import { fill } from "@/lib/i18n/locale";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { catalogEpisodesFor, type CatalogEpisodeOption } from "@/lib/characters/character-catalog";
import { getCharacterBlurDataUrl } from "@/lib/characters/character-image-blur";
import CharacterEpisodeSelect from "./CharacterEpisodeSelect";
import CharacterPortraitTilt from "./CharacterPortraitTilt";
import styles from "./CharacterCard.module.css";

/** 英文版並列中文圖鑑名（`Lingling 鈴鈴`）；中文版不填。 */
export type CatalogCharacter = Character & { zhName?: string };

type CharacterCardProps = {
  character: CatalogCharacter;
  recognized: boolean;
  /** 出場集數。預設由角色資料查中文全集；英文頁由頁面傳入有英文版的集數。 */
  episodes?: CatalogEpisodeOption[];
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

function shouldShowVehicle(character: Character): boolean {
  return !character.name.includes(character.vehicle);
}

function identityLabel(character: Character, { dict }: I18n): string {
  return shouldShowVehicle(character)
    ? fill(dict.characters.identity, { name: character.name, vehicle: character.vehicle })
    : character.name;
}

export default function CharacterCard({
  character,
  recognized,
  episodes = catalogEpisodesFor(character.appearsIn),
  i18n = zhI18n,
}: CharacterCardProps) {
  const t = i18n.dict.characters;
  const identity = identityLabel(character, i18n);
  const articleLabel = recognized
    ? fill(t.identityMet, { identity })
    : identity;
  const portraitSrc = character.ref ? `/${character.ref}` : null;
  const blurDataURL = portraitSrc ? getCharacterBlurDataUrl(portraitSrc) : undefined;

  return (
    <article
      id={character.id}
      className={`${styles.card} ${recognized ? styles.cardRecognized : ""}`}
      aria-label={articleLabel}
    >
      {character.ref ? (
        <div className={styles.portraitFrame}>
          <CharacterPortraitTilt className={styles.portraitMat}>
            <Image
              data-protected="image"
              draggable={false}
              src={markedImage(`/${character.ref}`)}
              alt={fill(t.portraitAlt, { name: character.name })}
              fill
              sizes="(max-width: 720px) 44vw, (max-width: 1100px) 28vw, 220px"
              className={styles.portrait}
              {...(blurDataURL
                ? { placeholder: "blur" as const, blurDataURL }
                : {})}
            />
          </CharacterPortraitTilt>
          {recognized && (
            <span className={`${styles.statusSticker} ${styles.stickerKnown}`} aria-hidden>
              {t.metSticker}
            </span>
          )}
        </div>
      ) : (
        recognized && (
          <span
            className={`${styles.statusSticker} ${styles.stickerStandalone} ${styles.stickerKnown}`}
          >
            {t.metSticker}
          </span>
        )
      )}
      <div className={styles.cardBody}>
        <h2 className={styles.cardTitle}>
          <span className={styles.name}>
            {character.name}
            {character.zhName ? (
              <>
                {" "}
                <span lang="zh-Hant" className={styles.zhName}>
                  {character.zhName}
                </span>
              </>
            ) : null}
          </span>
          {shouldShowVehicle(character) && (
            <>
              {" "}
              <span className={`${styles.vehicle} ${i18n.locale === "en" ? styles.vehicleOwnLine : ""}`.trim()}>{character.vehicle}</span>
            </>
          )}
        </h2>
        <p className={styles.personality}>{character.personality}</p>
        <CharacterEpisodeSelect
          characterName={character.name}
          episodes={episodes}
        />
      </div>
    </article>
  );
}
