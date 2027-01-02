import type { Story } from "@/data/content";
import { displayLabel, zhI18n, type I18n } from "@/lib/i18n/i18n";
import { isFallbackVehicle } from "@/lib/story/story-vehicle";
import { TagChip } from "./Chip";
import styles from "./StoryMeta.module.css";

type StoryMetaProps = {
  story: Story;
  align?: "center" | "left";
  showTags?: boolean;
  /** 供外層版面掛 grid-area 等定位用；只加在 EP／時長那一列。 */
  className?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function StoryMeta({
  story,
  align = "center",
  showTags = true,
  className,
  i18n = zhI18n,
}: StoryMetaProps) {
  const showVehicle = !isFallbackVehicle(story.vehicle);
  const topicTags = story.tags ?? [];
  const hasTagRow = showTags && (showVehicle || topicTags.length > 0);

  return (
    <>
      <div
        className={[
          styles.meta,
          align === "left" ? styles.metaLeft : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className={styles.ep}
          style={{ ["--ep-color" as string]: story.color }}
        >
          EP {story.ep}
        </span>
        {story.duration && (
          <span>
            {i18n.dict.story.duration} <span className={styles.durationValue}>{story.duration}</span>
          </span>
        )}
      </div>

      {hasTagRow && (
        <div
          className={`${styles.tags} ${align === "left" ? styles.tagsLeft : ""}`}
          data-testid="story-meta-tags"
        >
          {showVehicle && (
            <TagChip variant="vehicle" color={story.color}>
              {displayLabel(i18n.dict.vehicles, story.vehicle)}
            </TagChip>
          )}
          {topicTags.map((tag) => (
            <TagChip key={tag}>{tag}</TagChip>
          ))}
        </div>
      )}
    </>
  );
}
