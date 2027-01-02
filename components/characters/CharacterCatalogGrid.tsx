"use client";

import { useRecognizedCharacterIds } from "@/hooks/useRecognizedCharacters";
import type { CatalogEpisodeOption } from "@/lib/characters/character-catalog";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import CharacterCard, { type CatalogCharacter } from "./CharacterCard";
import styles from "./CharacterCatalogGrid.module.css";

type CharacterCatalogGridProps = {
  characters: CatalogCharacter[];
  /** 角色 id → 可選集數。英文頁必傳，只含有英文版的集數。 */
  episodesById?: Readonly<Record<string, CatalogEpisodeOption[]>>;
};

export default function CharacterCatalogGrid({
  characters,
  episodesById,
}: CharacterCatalogGridProps) {
  const i18n = useI18n();
  const recognizedIds = useRecognizedCharacterIds(characters);

  return (
    <section className={styles.grid} aria-label={i18n.dict.characters.list}>
      {characters.map((character) => (
        <CharacterCard
          key={character.id}
          character={character}
          recognized={recognizedIds.has(character.id)}
          episodes={episodesById ? (episodesById[character.id] ?? []) : undefined}
          i18n={i18n}
        />
      ))}
    </section>
  );
}
