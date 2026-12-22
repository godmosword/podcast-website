"use client";

import { useEffect } from "react";
import { recordReflectionShown } from "@/lib/engagement";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import styles from "./ReflectionPrompt.module.css";

type Props = {
  slug: string;
  child: string;
  parentFollowUp: string;
  accent?: string;
  compact?: boolean;
};

export default function ReflectionPrompt({
  slug,
  child,
  parentFollowUp,
  accent,
  compact = false,
}: Props) {
  const t = useI18n().dict.story;
  useEffect(() => {
    recordReflectionShown(slug);
  }, [slug]);

  return (
    <section
      className={`${styles.wrap} ${compact ? styles.compact : ""}`}
      style={accent ? { ["--accent" as string]: accent } : undefined}
      aria-labelledby={`reflection-${slug}`}
    >
      {/* tabIndex -1：「想聊一下」展開後焦點移到這裡（useFocusOnReveal），不進 Tab 順序。 */}
      <h2 id={`reflection-${slug}`} className={styles.heading} tabIndex={-1}>
        {t.reflection}
      </h2>
      <p className={styles.child}>{child}</p>
      <p className={styles.parent}>
        <span className={styles.parentLabel}>{t.forParents}</span>
        {parentFollowUp}
      </p>
    </section>
  );
}
