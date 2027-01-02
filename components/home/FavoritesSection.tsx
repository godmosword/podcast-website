"use client";

import { useEffect, useState } from "react";
import { getStories, getStory, type Story } from "@/data/content";
import { getFavorites } from "@/lib/favorites";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { isReturningToStoryList } from "@/lib/story/story-list-return";
import StoryCard from "../story/StoryCard";
import Icon from "../ui/Icon";
import styles from "./FavoritesSection.module.css";

type FavoritesSectionProps = {
  /**
   * /stories 把這段排在選單與目錄之間（看板 3-3）：有收藏時在後面接目錄標題，
   * 目錄第一張卡才不會看起來像收藏的下一張。提示就不再重複總數。
   */
  catalogHeading?: string;
  /**
   * 可以顯示的集數。英文頁一定要傳英文版的清單：收藏存在同一個瀏覽器，
   * 不傳的話，沒有英文版的集數會變成中文卡片，點進去是 404。中文頁不傳，查全集。
   */
  stories?: Story[];
};

export default function FavoritesSection({
  catalogHeading,
  stories,
}: FavoritesSectionProps = {}) {
  const i18n = useI18n();
  const t = i18n.dict.stories;
  // 按「回故事屋」回來時第一次 render 就要有收藏，目錄才不會先放好位置又被推下去。
  // 整頁載入時沒有返回資料，和伺服器輸出一致。
  const [slugs, setSlugs] = useState<string[]>(() => (isReturningToStoryList() ? getFavorites() : []));

  useEffect(() => {
    setSlugs(getFavorites());
  }, []);

  const favoriteStories = slugs
    .map((slug) => (stories ? stories.find((story) => story.slug === slug) : getStory(slug)))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  if (favoriteStories.length === 0) return null;

  return (
    <>
      <section className={styles.section}>
        <h2 className={styles.heading}>
          <Icon name="heart" size={22} className={styles.headingIcon} /> {t.favorites}
        </h2>
        <ul className={styles.list} data-story-list="favorites">
          {favoriteStories.map((story, i) => (
            <li key={story.slug}>
              <StoryCard story={story} index={i} sharedCoverMorph={false} hideMeta i18n={i18n} />
            </li>
          ))}
        </ul>
        <p className={styles.hint}>
          {catalogHeading
            ? t.favoritesHint
            : t.favoritesHint +
              fill(t.favoritesTotal, { n: (stories ?? getStories()).length })}
        </p>
      </section>
      {catalogHeading ? <h2 className={styles.catalogHeading}>{catalogHeading}</h2> : null}
    </>
  );
}
