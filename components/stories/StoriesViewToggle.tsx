"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { playSfx } from "@/lib/sfx";
import {
  applyStoriesView,
  readStoriesViewFromDocument,
  type StoriesView,
} from "@/lib/story/stories-view";
import styles from "./StoriesViewToggle.module.css";

export default function StoriesViewToggle() {
  const t = useI18n().dict.stories;
  const options: readonly { view: StoriesView; label: string }[] = [
    { view: "grid", label: t.viewGrid },
    { view: "list", label: t.viewList },
  ];
  const [view, setView] = useState<StoriesView>("grid");

  useEffect(() => {
    setView(readStoriesViewFromDocument());
  }, []);

  function select(next: StoriesView) {
    if (next === view) return;
    playSfx("tap");
    applyStoriesView(next);
    setView(next);
  }

  return (
    <div className={styles.wrap} role="group" aria-label={t.viewLabel}>
      {options.map((option) => {
        const active = view === option.view;
        return (
          <button
            key={option.view}
            type="button"
            className={`${styles.segment} ${active ? styles.segmentActive : ""}`}
            onClick={() => select(option.view)}
            aria-pressed={active}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
