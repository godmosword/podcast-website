"use client";

import { useCompletedStories } from "@/hooks/useCompletedStories";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import Icon from "@/components/ui/Icon";
import styles from "./StoryProgressBadge.module.css";

type StoryProgressBadgeProps = {
  slug: string;
  /** 目錄頁由父層集中訂閱，避免每張卡各自建立 progress store listener。 */
  completedStories?: ReadonlySet<string>;
};

function Badge() {
  const { dict } = useI18n();
  return (
    <span className={styles.badge} role="img" aria-label={dict.story.completed}>
      <Icon name="star" size={18} />
    </span>
  );
}

function LiveStoryProgressBadge({ slug }: { slug: string }) {
  const completed = useCompletedStories();
  if (!completed.has(slug)) return null;
  return <Badge />;
}

/**
 * 「已聽完」星章，貼在故事封面右上角。
 *
 * 語彙與宇宙地圖一致（`ZoneSheet` 的 `⭐` + `aria-label="已聽完"`、島嶼星章），
 * 讓「卡片得星 → 島嶼星章成長」是同一件事，兒童只需學一次符號。
 *
 * 只表達「聽完」單一狀態：progress store 的 `continue` 是全站單一欄位（只記最近
 * 一集），做成「聽到一半」會導致標記至多出現一張、且因為改聽別集而無預警消失，
 * 對幼兒是反向學習訊號。「繼續聽」動線另由 `lib/player/continue-playback` 既有入口負責。
 */
export default function StoryProgressBadge({ slug, completedStories }: StoryProgressBadgeProps) {
  if (completedStories) {
    return completedStories.has(slug) ? <Badge /> : null;
  }
  return <LiveStoryProgressBadge slug={slug} />;
}
