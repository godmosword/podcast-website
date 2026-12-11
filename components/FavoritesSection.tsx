"use client";

import { useEffect, useState } from "react";
import { getStories, getStory } from "@/data/content";
import { getFavorites } from "@/lib/favorites";
import StoryCard from "./StoryCard";
import Icon from "./ui/Icon";
import styles from "./FavoritesSection.module.css";

type FavoritesSectionProps = {
  /**
   * /stories 把這段排在選單與目錄之間（看板 3-3）：有收藏時在後面接目錄標題，
   * 目錄第一張卡才不會看起來像收藏的下一張。提示就不再重複總數。
   */
  catalogHeading?: string;
};

export default function FavoritesSection({ catalogHeading }: FavoritesSectionProps = {}) {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    setSlugs(getFavorites());
  }, []);

  const favoriteStories = slugs
    .map((slug) => getStory(slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  if (favoriteStories.length === 0) return null;

  return (
    <>
      <section className={styles.section}>
        <h2 className={styles.heading}>
          <Icon name="heart" size={22} className={styles.headingIcon} /> 常聽的故事
        </h2>
        <ul className={styles.list}>
          {favoriteStories.map((story, i) => (
            <li key={story.slug}>
              <StoryCard story={story} index={i} sharedCoverMorph={false} hideMeta />
            </li>
          ))}
        </ul>
        <p className={styles.hint}>
          {catalogHeading
            ? "在故事頁點「加入最愛」即可收藏。"
            : `在故事頁點「加入最愛」即可收藏。共 ${getStories().length} 則故事可探索。`}
        </p>
      </section>
      {catalogHeading ? <h2 className={styles.catalogHeading}>{catalogHeading}</h2> : null}
    </>
  );
}
