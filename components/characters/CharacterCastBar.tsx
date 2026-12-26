import Image from "next/image";
import Link from "next/link";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { localePath } from "@/lib/i18n/locale";
import type { CatalogCharacter } from "./CharacterCard";
import styles from "./CharacterCastBar.module.css";

type CharacterCastBarProps = {
  characters: readonly CatalogCharacter[];
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/** 單集出場條：角色插畫加名稱，連到圖鑑錨點。 */
export default function CharacterCastBar({
  characters,
  i18n = zhI18n,
}: CharacterCastBarProps) {
  if (characters.length === 0) return null;

  return (
    <ul className={styles.list}>
      {characters.map((character) => (
        <li key={character.id} className={styles.item}>
          <Link href={localePath(i18n.locale, `/characters#${character.id}`)} className={styles.link}>
            {character.ref && (
              <Image
                data-protected="image"
                draggable={false}
                src={`/${character.ref}`}
                alt=""
                width={32}
                height={32}
                className={styles.avatar}
              />
            )}
            {character.name}
            {character.zhName ? (
              <>
                {" "}
                <span lang="zh-Hant" style={{ whiteSpace: "nowrap" }}>
                  {character.zhName}
                </span>
              </>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
