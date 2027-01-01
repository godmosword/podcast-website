"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import DuduMoment from "@/components/dudu/DuduMoment";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import Icon from "../ui/Icon";
import styles from "./StoryPlayer.module.css";

type StoryBedtimeScreenProps = {
  title: string;
  backHref: string;
  onResume: () => void;
};

/**
 * 睡前定時到點的畫面。故事還沒聽完，所以不慶祝、不推下一集、不問反思；
 * 進度留著，按「繼續聽」或隔天再打開都從停下的地方接著播。
 * 兩顆鈕都用次要樣式：睡前的畫面不該有一塊最亮的地方叫孩子再聽。
 */
export default function StoryBedtimeScreen({ title, backHref, onResume }: StoryBedtimeScreenProps) {
  const t = useI18n().dict.player;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 故事講到一半停下，控制列與頂欄（含原本的 h1）整個移除：把焦點接到標題，讀屏才知道發生什麼事。
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={styles.endScreen}>
      <DuduMoment variant="badge" emotion="bye" label={t.bedtimeEndedLabel} />
      <h1 ref={headingRef} tabIndex={-1} className={`${styles.endTitle} ${styles.bedtimeTitle}`}>
        {t.bedtimeEnded} <Icon name="moon" size={24} className={styles.endTitleIcon} />
      </h1>
      <p className={styles.endSubtitle}>{title}</p>
      <div className={styles.endActions}>
        <button type="button" className={styles.endBtnSecondary} onClick={onResume}>
          {t.resume}
        </button>
        <Link href={backHref} className={styles.endBtnSecondary}>
          {t.backToStory}
        </Link>
      </div>
    </div>
  );
}
