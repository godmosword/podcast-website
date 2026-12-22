"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import DuduMoment from "@/components/dudu/DuduMoment";
import { fill, localePath } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { requestCelebration } from "@/lib/celebration";
import { useFocusOnReveal } from "@/hooks/useFocusOnReveal";
import Sparkle from "./decor/Sparkle";
import Icon from "./ui/Icon";
import decor from "./decor/decor.module.css";
import styles from "./StoryPlayer.module.css";

export type StoryEndReflectionPrompt = {
  child: string;
  parentFollowUp: string;
};

export type StoryEndReflectionComponentProps = {
  slug: string;
  child: string;
  parentFollowUp: string;
  accent?: string;
  compact?: boolean;
};

export type StoryEndScreenProps = {
  slug: string;
  title: string;
  backHref: string;
  nextStorySlug?: string;
  nextStoryTitle?: string;
  reflectionPrompt?: StoryEndReflectionPrompt;
  ReflectionComponent?: ComponentType<StoryEndReflectionComponentProps>;
  initialReflectionOpen?: boolean;
  onReplay: () => void;
};

export default function StoryEndScreen({
  slug,
  title,
  backHref,
  nextStorySlug,
  nextStoryTitle,
  reflectionPrompt,
  ReflectionComponent,
  initialReflectionOpen = false,
  onReplay,
}: StoryEndScreenProps) {
  const { locale, dict } = useI18n();
  const t = dict.player;
  const [reflectionOpen, setReflectionOpen] = useState(initialReflectionOpen);
  // 只有按「想聊一下」打開才移焦點；預設展開（initialReflectionOpen）不搶焦點。
  const [openedByUser, setOpenedByUser] = useState(false);
  const reflectionRef = useRef<HTMLDivElement>(null);
  useFocusOnReveal(reflectionRef, openedByUser);

  useEffect(() => {
    requestCelebration("story_end");
  }, []);

  const canOpenReflection = Boolean(reflectionPrompt && ReflectionComponent);
  const reflectionPanelId = `${slug}-quiet-reflection`;

  return (
    <div className={styles.endScreen}>
      <DuduMoment
        variant="badge"
        emotion="star"
        label={t.endedLabel}
      />
      <Sparkle
        className={`${styles.endSparkle} ${styles.endSparkle1} ${decor.sparkleAnim}`}
        size={26}
      />
      <Sparkle
        className={`${styles.endSparkle} ${styles.endSparkle2} ${decor.sparkleAnim}`}
        size={18}
      />
      <p className={styles.endTitle}>
        {t.ended} <Icon name="moon" size={24} className={styles.endTitleIcon} />
      </p>
      <p className={styles.endSubtitle}>{title}</p>

      <div className={styles.endActions}>
        <button
          type="button"
          className={styles.endBtn}
          onClick={onReplay}
        >
          {t.listenAgain}
        </button>
        <Link href={backHref} className={styles.endBtnSecondary}>
          {t.backToStory}
        </Link>
        {nextStorySlug && nextStoryTitle && (
          <Link
            href={localePath(locale, `/story/${nextStorySlug}/play`)}
            className={styles.endBtnSecondary}
          >
            {fill(t.nextStory, { title: nextStoryTitle })}
          </Link>
        )}
      </div>

      {canOpenReflection ? (
        <div className={styles.endOptional}>
          {!reflectionOpen ? (
            <button
              type="button"
              className={styles.endPromptToggle}
              aria-expanded="false"
              aria-controls={reflectionPanelId}
              onClick={() => {
                setReflectionOpen(true);
                setOpenedByUser(true);
              }}
            >
              {t.talk}
            </button>
          ) : null}

          {reflectionOpen && reflectionPrompt && ReflectionComponent ? (
            <div id={reflectionPanelId} ref={reflectionRef} className={styles.endReflection}>
              <ReflectionComponent
                slug={slug}
                child={reflectionPrompt.child}
                parentFollowUp={reflectionPrompt.parentFollowUp}
                compact
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
