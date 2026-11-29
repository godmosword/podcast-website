"use client";

import { useEffect } from "react";
import { recordReflectionShown } from "@/lib/engagement";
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
        一起想想看
      </h2>
      <p className={styles.child}>{child}</p>
      <p className={styles.parent}>
        <span className={styles.parentLabel}>給家長：</span>
        {parentFollowUp}
      </p>
    </section>
  );
}
