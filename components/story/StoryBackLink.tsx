"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { localeFromPath } from "@/lib/i18n/locale";
import {
  getStoryListReturn,
  startStoryListReturn,
  storyListReturnHref,
  subscribeStoryListReturn,
} from "@/lib/story/story-list-return";

type StoryBackLinkProps = {
  /** 直接開單集、重新整理後，或換了語系時的去處。 */
  fallbackHref: string;
  className?: string;
  children: ReactNode;
};

/** 單集頁的「回故事屋」：從列表點進來的，回到那個列表（含篩選）；捲動與焦點由列表頁還原。 */
export default function StoryBackLink({ fallbackHref, className, children }: StoryBackLinkProps) {
  const saved = useSyncExternalStore(subscribeStoryListReturn, getStoryListReturn, () => null);
  const target = saved && localeFromPath(saved.path) === localeFromPath(fallbackHref) ? saved : null;

  return (
    <Link
      href={target ? storyListReturnHref(target) : fallbackHref}
      scroll={!target}
      onNavigate={target ? startStoryListReturn : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}
