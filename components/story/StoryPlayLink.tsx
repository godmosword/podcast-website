"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { loadContinue } from "@/lib/player/continue-playback";
import { cancelPlaybackUnlessAt, isPlaybackStarting, startPlayback } from "@/lib/player/started-playback";

type StoryPlayLinkProps = {
  href: string;
  slug: string;
  audioSrc: string;
  className?: string;
  "aria-label"?: string;
  children: ReactNode;
};

/**
 * 單集頁的「開始看故事」：按下去就出聲，播放器接著同一段聲音播，不用再按一次。
 *
 * 一定要在這一按裡呼叫 play()，換頁後才播會被瀏覽器擋住。不等它播起來就換頁，
 * 慢速網路才不會像沒按到。`onNavigate` 只在同一分頁換頁時觸發，另開分頁不會出聲。
 */
export default function StoryPlayLink({ href, slug, audioSrc, children, ...rest }: StoryPlayLinkProps) {
  useEffect(() => () => cancelPlaybackUnlessAt(href), [href]);

  function play() {
    // 換頁慢時孩子會再按一次：已經在播就別從頭再來。
    if (isPlaybackStarting(slug)) return;
    const saved = loadContinue();
    void startPlayback({
      slug,
      src: audioSrc,
      source: "story_page",
      startAt: saved?.slug === slug ? saved.time : 0,
    }).catch(() => {
      // 播放器接手時會顯示「再按一次播放」或載入失敗，這裡不用處理。
    });
  }

  return (
    <Link href={href} onNavigate={play} {...rest}>
      {children}
    </Link>
  );
}
