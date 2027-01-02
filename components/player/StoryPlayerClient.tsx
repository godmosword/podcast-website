"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { StoryPlayerProps } from "./StoryPlayer";
import StoryPlayerSkeleton from "./StoryPlayerSkeleton";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { cancelStartedPlayback, hasStartedPlayback } from "@/lib/player/started-playback";
import { initialCaptionBand } from "@/lib/story/story-caption-band";

type SkeletonProps = { image?: string; color?: string; captionBand?: "md" | "off" };

// dynamic 的 loading 拿不到 props，第一張插圖與每集色經 context 傳進骨架。
const SkeletonContext = createContext<SkeletonProps>({});

function DynamicLoadingSkeleton() {
  const i18n = useI18n();
  return <StoryPlayerSkeleton {...useContext(SkeletonContext)} i18n={i18n} />;
}

// 播放器是全站最大的互動元件，且只用於 noindex 的播放頁。
// 以 ssr:false 動態載入，讓播放頁初始 JS 更輕、互動更快；
// 載入期間的骨架由伺服器先輸出第一張插圖（看板 3-1），首圖不必等播放器的 JS。
const StoryPlayer = dynamic(() => import("./StoryPlayer"), {
  ssr: false,
  loading: () => <DynamicLoadingSkeleton />,
});

export default function StoryPlayerClient(props: StoryPlayerProps) {
  const i18n = useI18n();
  const pathname = usePathname();
  const [adoptStartedPlayback, setAdoptStartedPlayback] = useState<
    boolean | null
  >(props.adoptStartedPlayback ?? null);

  // Next can prefetch this client component while the browser is still on the
  // landing page. Resolve the query after navigation, and rerun when the
  // pathname changes, so the prefetch does not cache a false autoplay flag.
  useEffect(() => {
    if (props.adoptStartedPlayback !== undefined) {
      setAdoptStartedPlayback(props.adoptStartedPlayback);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    setAdoptStartedPlayback(
      pathname?.endsWith("/play") === true &&
        (hasStartedPlayback(props.slug) ||
          (params.get("autoplay") === "1" && params.get("from") === "landing")),
    );
  }, [pathname, props.adoptStartedPlayback, props.slug]);

  // 播放器的程式還沒載完就離開，或根本載不下來：沒有人接手的聲音要停掉。
  // 晚一拍才停，React Strict Mode 在開發時重跑 effect 不會誤停。
  const releaseTimer = useRef<number | null>(null);
  useEffect(() => {
    if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    releaseTimer.current = null;
    return () => {
      releaseTimer.current = window.setTimeout(() => {
        if (hasStartedPlayback(props.slug)) cancelStartedPlayback();
      }, 0);
    };
  }, [props.slug]);

  const skeleton: SkeletonProps = {
    image: props.images[0],
    color: props.color,
    captionBand: initialCaptionBand(props.subtitles, props.captions),
  };

  if (adoptStartedPlayback === null) {
    return <StoryPlayerSkeleton {...skeleton} i18n={i18n} />;
  }

  return (
    <SkeletonContext.Provider value={skeleton}>
      <StoryPlayer {...props} adoptStartedPlayback={adoptStartedPlayback} />
    </SkeletonContext.Provider>
  );
}
