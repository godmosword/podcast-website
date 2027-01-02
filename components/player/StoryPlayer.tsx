"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTheme } from "@/components/site/ThemeProvider";
import {
  getCaptionSizeFromStore,
  getNightPromptDismissedFromStore,
  setCaptionSizeInStore,
  setNightPromptDismissedInStore,
  type CaptionSize,
} from "@/lib/progress-store";
import { useBedtimeTimer } from "@/hooks/useBedtimeTimer";
import { useContinuePlayback } from "@/hooks/useContinuePlayback";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { LIGHT_THEME, NIGHT_THEME } from "@/lib/theme";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import {
  clearMediaSession,
  setMediaSessionHandlers,
  setMediaSessionMetadata,
  setMediaSessionPlaybackState,
  setMediaSessionPositionState,
} from "@/lib/player/media-session";
import { trackStoryCompleted, trackStoryPlayStart } from "@/lib/analytics";
import {
  addStorySeconds,
  createPlaybackClock,
  notePlaybackTime,
  recordStoryCompletion,
  recordStoryPlay,
  takePendingSeconds,
  type PlaybackClock,
} from "@/lib/activity-log";
import { clockDurationSeconds } from "@/lib/player/clock-duration";
import { takeStartedPlayback, type PlaybackSource, type StartedPlayback } from "@/lib/player/started-playback";
import {
  playbackHasFutureData,
  shouldHoldAudioBusyOnPlayRequest,
  shouldMarkBusyOnStalled,
} from "@/lib/player/player-buffer";
import { applyUserPlayAudible } from "@/lib/player/player-audible";
import { imageErrored, imageLoaded, NO_IMAGE_FALLBACK } from "@/lib/story/story-image-fallback";
import { playSfx, isSfxEnabled, setSfxEnabled } from "@/lib/sfx";
import {
  isStoryPlayRaster,
  storyIdleCacheUrls,
  storyPlaybackProtectUrls,
} from "@/lib/player/story-play-image";
import SfxToggle from "../site/SfxToggle";
import StoryBedtimeScreen from "./StoryBedtimeScreen";
import StoryEndScreen from "./StoryEndScreen";
import StoryCaptionStack from "./StoryCaptionStack";
import StoryPlayPicture from "./StoryPlayPicture";
import Icon from "../ui/Icon";
import {
  activeCueIndex,
  captionWindow,
  resolveCaptionStackState,
} from "@/lib/story/subtitle-cue";
import { shouldRunKenBurns } from "@/lib/player/player-stage";
import {
  illustrationIndexAt,
  illustrationSkipTarget,
  illustrationStartTimes,
  type IllustrationSkipDirection,
} from "@/lib/player/player-skip";

// 結尾才出現的反思卡 / 僅 ?cue=1 的對時面板：動態載入，縮小播放器主 chunk。
const ReflectionPrompt = dynamic(
  () => import("@/components/story/ReflectionPrompt"),
  { ssr: false },
);
const StoryCuePanel = dynamic(() => import("./StoryCuePanel"), { ssr: false });
import Wheel from "../decor/Wheel";
import {
  CaptionsIcon,
  RepeatIcon,
  RewindIcon,
  ForwardIcon,
  StopIcon,
  PlayGlyph,
  PauseGlyph,
} from "../decor/PlayerIcon";
import decor from "../decor/decor.module.css";
import { hasStoryCaptionContent } from "@/lib/story/story-caption-band";
import styles from "./StoryPlayer.module.css";

export type StoryPlayerProps = {
  slug: string;
  title: string;
  color: string;
  images: string[];
  audio: string;
  captions?: string[];
  /** 即時字幕（舊式）：每句起始秒數，與頁數一一對應且遞增。 */
  captionTimes?: number[];
  /** 即時字幕軌（轉錄產生）：獨立於翻頁，依音檔時間顯示。 */
  subtitles?: { t: number; text: string }[];
  backHref?: string;
  nextStorySlug?: string;
  nextStoryTitle?: string;
  reflectionPrompt?: {
    child: string;
    parentFollowUp: string;
  };
  /** 首頁或單集頁的播放鈕已在同一次 click gesture 啟播；播放器掛載後接管該音訊。 */
  adoptStartedPlayback?: boolean;
  /** 資料層時長（例如 9:38）。音檔元資料還沒到時，進度條先顯示這個，避免停在 0:00／0:00。 */
  durationLabel?: string;
};

const SWIPE_THRESHOLD = 50;
const BEDTIME_OPTIONS = [15, 30, 45] as const;

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function isInteractiveKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (isEditableKeyboardTarget(target)) return true;
  return Boolean(
    target.closest(
      "button, a, [role='button'], [role='option'], [role='menuitem'], [role='menuitemradio']",
    ),
  );
}

// 字幕字級偏好（跨集保留於 progress-store）。
const CAPTION_SIZES = ["sm", "md", "lg"] as const;

function isCaptionSize(v: unknown): v is CaptionSize {
  return typeof v === "string" && (CAPTION_SIZES as readonly string[]).includes(v);
}

export default function StoryPlayer({
  slug,
  title,
  color,
  images,
  audio,
  captions,
  captionTimes,
  subtitles,
  backHref = "/",
  nextStorySlug,
  nextStoryTitle,
  reflectionPrompt,
  adoptStartedPlayback = false,
  durationLabel,
}: StoryPlayerProps) {
  const { locale, dict } = useI18n();
  const t = dict.player;
  // 字幕一直是中文；英文頁要標語言，讀屏才會用中文語音念。
  const captionLang = locale === "en" ? "zh-Hant" : undefined;
  const captionSizeLabel: Record<CaptionSize, string> = {
    sm: t.sizeSm,
    md: t.sizeMd,
    lg: t.sizeLg,
  };
  const [page, setPage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mediaError, setMediaError] = useState<"audio" | null>(null);
  /** 現代格式載入失敗的插圖，這些改用 JPG：<picture> 遇到 AVIF 404 不會自己退回（ep-33～36）。 */
  const [imageFallback, setImageFallback] = useState(NO_IMAGE_FALLBACK);
  const [firstImageShown, setFirstImageShown] = useState(false);
  const currentImage = images[page] ?? "";
  const imageFailed = imageFallback.failed.has(currentImage);
  const [playBlocked, setPlayBlocked] = useState(false);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  /** 為什麼停在結束畫面：整集播完，或睡前定時到了（沒聽完，不算完播）。 */
  const [ending, setEnding] = useState<"finished" | "bedtime" | null>(null);
  const hasEnded = ending !== null;
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => clockDurationSeconds(durationLabel));
  /** 使用者已經要求播放（或從首頁接手正在播的音檔）之後，才顯示「正在載入」。 */
  const [audioBusy, setAudioBusy] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showNightPrompt, setShowNightPrompt] = useState(false);
  const { theme, setMode } = useTheme();
  const [cueMode, setCueMode] = useState(false);
  const [cueMarks, setCueMarks] = useState<number[]>([]);
  const [cueCopied, setCueCopied] = useState(false);
  const [cueNow, setCueNow] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [captionSize, setCaptionSize] = useState<CaptionSize>("md");
  const [pageVisible, setPageVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const wantsPlayRef = useRef(false);
  const nativeAudioRef = useRef<HTMLAudioElement | null>(null);
  const adoptedRef = useRef<StartedPlayback | null>(null);
  const adoptedReleaseTimerRef = useRef<number | null>(null);
  const transportRef = useRef<{
    togglePlay: () => void;
    skipIllustration: (direction: IllustrationSkipDirection) => void;
  }>({ togglePlay: () => {}, skipIllustration: () => {} });
  const touchStartX = useRef<number | null>(null);
  const timerWrapRef = useRef<HTMLDivElement>(null);
  const timerButtonRef = useRef<HTMLButtonElement>(null);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const focusPlayOnResumeRef = useRef(false);
  const nightPromptRef = useRef<HTMLDivElement>(null);
  const completionRecorded = useRef(false);
  const playStartRecorded = useRef(false);
  const playbackClockRef = useRef<PlaybackClock>(createPlaybackClock());
  const hiddenMediaTimeRef = useRef<number | null>(null);
  const pageHiddenRef = useRef(false);

  const flushStoryActivity = useCallback(() => {
    const seconds = takePendingSeconds(playbackClockRef.current);
    if (seconds > 0) addStorySeconds(slug, seconds);
  }, [slug]);

  const recordPlayStart = useCallback(
    (source: PlaybackSource) => {
      if (playStartRecorded.current) return;
      playStartRecorded.current = true;
      trackStoryPlayStart(slug, source);
      recordStoryPlay(slug);
    },
    [slug],
  );

  const setNativeAudioRef = useCallback((node: HTMLAudioElement | null) => {
    nativeAudioRef.current = node;
    if (!adoptedRef.current) audioRef.current = node;
  }, []);

  // 最先執行的 effect：在其他播放器 effects 綁事件前接管已啟播的音訊。
  useEffect(() => {
    if (!adoptStartedPlayback) return;
    if (adoptedReleaseTimerRef.current !== null) {
      window.clearTimeout(adoptedReleaseTimerRef.current);
      adoptedReleaseTimerRef.current = null;
    }
    const playback = adoptedRef.current ?? takeStartedPlayback(slug);
    if (!playback) return;
    const { audio: adopted, source, started } = playback;

    adoptedRef.current = playback;
    audioRef.current = adopted;
    // 前一頁那一按已經是播放：接手時直接出聲，不要再停在靜音。
    applyUserPlayAudible(adopted, isSfxEnabled(), setSfxEnabled);
    wantsPlayRef.current = true;
    if (!adopted.paused) recordPlayStart(source);
    setIsPlaying(!adopted.paused);
    setAudioBusy(adopted.paused || adopted.readyState < HTMLMediaElement.HAVE_FUTURE_DATA);
    // 只放下、不重新蓋上載入畫面：首圖可能已經出來了，聲音還在載入由 audioBusy 顯示。
    if (adopted.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) setIsLoading(false);
    if (Number.isFinite(adopted.duration) && adopted.duration > 0) setDuration(adopted.duration);
    started.catch((err: unknown) => {
      if (audioRef.current !== adopted) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      setIsPlaying(false);
      setAudioBusy(false);
      // 音檔壞掉的 error 事件可能在接手前就發過了，這裡補上。
      if (adopted.error) setMediaError("audio");
      else setPlayBlocked(true);
    });

    return () => {
      // React Strict Mode runs effect cleanup/setup once during development.
      // Defer disposal so that cycle can reuse the same user-gesture audio.
      adoptedReleaseTimerRef.current = window.setTimeout(() => {
        if (adoptedRef.current !== playback) return;
        adopted.pause();
        adopted.removeAttribute("src");
        adopted.load();
        adoptedRef.current = null;
        audioRef.current = nativeAudioRef.current;
        adoptedReleaseTimerRef.current = null;
      }, 0);
    };
  }, [adoptStartedPlayback, recordPlayStart, slug]);

  const total = images.length;
  /**
   * 單圖集（只有封面）沒有下一張可翻：「上一張」會把整集倒回 0:00，孩子點畫面就重頭。
   * 所以翻頁入口（控制列兩顆鈕、點畫面左右、滑動、方向鍵、鎖屏上下首）只在多圖集出現。
   */
  const canPage = total > 1;
  const hasSubtitles = Array.isArray(subtitles) && subtitles.length > 0;
  /** 有任何字幕可顯示（逐句字幕或場景字幕）；都沒有時不讓出字幕帶，免得留一條空的。 */
  const hasCaptionContent = hasStoryCaptionContent(subtitles, captions);
  const hasCueTimes =
    Array.isArray(captionTimes) && captionTimes.length === total;
  // 有側車字幕時逐句顯示；無字幕時用 captions（每幕一句摘要）＋ captionTimes 換頁。
  const sceneCaptions =
    !hasSubtitles &&
    Array.isArray(captions) &&
    captions.length === total &&
    hasCueTimes;

  const captionStackState = resolveCaptionStackState({
    hasSubtitles,
    subtitles,
    subIndex,
    sceneCaptions,
    captions,
    page,
    total,
  });
  const captionStackWindow = captionStackState
    ? captionWindow(captionStackState.lines, captionStackState.activeIndex)
    : null;
  const captionCueKey = captionStackState
    ? `${captionStackState.mode}-${captionStackState.activeIndex}`
    : "none";

  // 無堆疊模式時的單行 fallback（舊 captions 未對齊頁數）
  const fallbackCaption =
    !captionStackWindow?.current && subtitlesOn && !hasEnded
      ? hasSubtitles
        ? subtitles![subIndex]?.text
        : captions?.[page]
      : null;

  // 字幕對時模式：播放頁網址帶 ?cue=1 時啟用（純客戶端偵測，頁面維持 SSG）。
  // 這是自己人對中文字幕用的工具，英文版不開。
  useEffect(() => {
    if (locale !== "zh") return;
    if (new URLSearchParams(window.location.search).get("cue") === "1") {
      setCueMode(true);
    }
  }, [locale]);

  // 還原字幕字級偏好（SSR 初值固定 md，掛載後才讀，避免 hydration mismatch）。
  useEffect(() => {
    try {
      const saved = getCaptionSizeFromStore();
      if (isCaptionSize(saved)) setCaptionSize(saved);
    } catch {
      // store 不可用時維持預設。
    }
  }, []);

  // D6：背景分頁隱藏時暫停 Ken Burns。
  useEffect(() => {
    const update = () => {
      setPageVisible(document.visibilityState === "visible");
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // 分頁隱藏時先把已播放秒數寫入。回到前景時，用音檔時間差補上背景播放，
  // 不走 2 秒跳躍上限（那個上限只拿來忽略拖曳）。
  useEffect(() => {
    const onVisibility = () => {
      const el = audioRef.current;
      if (document.visibilityState === "hidden") {
        pageHiddenRef.current = true;
        flushStoryActivity();
        hiddenMediaTimeRef.current =
          el && Number.isFinite(el.currentTime) ? el.currentTime : null;
        return;
      }
      pageHiddenRef.current = false;
      const start = hiddenMediaTimeRef.current;
      hiddenMediaTimeRef.current = null;
      if (el && start != null && !el.paused && Number.isFinite(el.currentTime)) {
        const delta = el.currentTime - start;
        const whole = Math.floor(delta);
        if (whole > 0 && whole <= 30 * 60) addStorySeconds(slug, whole);
      }
      if (el && Number.isFinite(el.currentTime)) {
        playbackClockRef.current.lastMediaTime = el.currentTime;
        playbackClockRef.current.pendingSeconds = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      flushStoryActivity();
    };
  }, [flushStoryActivity, slug]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const kenBurnsActive = shouldRunKenBurns({
    isPlaying,
    pageVisible,
    hasEnded,
    isLoading,
    prefersReducedMotion,
  });

  function cycleCaptionSize() {
    setCaptionSize((cur) => {
      const idx = CAPTION_SIZES.indexOf(cur);
      const next = CAPTION_SIZES[(idx + 1) % CAPTION_SIZES.length];
      try {
        setCaptionSizeInStore(next);
      } catch {
        // 寫入失敗時不阻斷切換，僅本次有效。
      }
      return next;
    });
  }

  // 對時模式：每 100ms 更新目前秒數顯示（不影響正常播放路徑）。
  useEffect(() => {
    if (!cueMode) return;
    const id = window.setInterval(() => {
      setCueNow(audioRef.current?.currentTime ?? 0);
    }, 100);
    return () => window.clearInterval(id);
  }, [cueMode]);

  const closeTimer = useCallback(() => {
    setShowTimer(false);
    window.requestAnimationFrame(() => timerButtonRef.current?.focus());
  }, []);

  const closeNightPrompt = useCallback(() => {
    setShowNightPrompt(false);
    window.requestAnimationFrame(() => timerButtonRef.current?.focus());
  }, []);

  useFocusTrap(showNightPrompt, nightPromptRef, { initialFocus: "none" });

  function handleTimerMenuKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>("button"),
    );
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      items[(index + 1 + items.length) % items.length]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items.at(-1)?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeTimer();
    }
  }

  // 只在打開後的下一幀移一次焦點。useFocusTrap 的同步 focus 在 CI 上常常
  // 趕在按鈕排版前（offsetParent 還是 null）就落空；若兩邊都移，本機又會在
  // Tab 循環中途把焦點拉回「好呀」。
  useEffect(() => {
    if (!showNightPrompt) return;
    const frame = window.requestAnimationFrame(() => {
      nightPromptRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showNightPrompt]);

  // Tab 圈禁交給 useFocusTrap。Escape 仍在這個對話框上收。
  function handleNightPromptKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeNightPrompt();
    }
  }

  // 睡前定時選單：點選單外或按 Esc 自動收起。
  useEffect(() => {
    if (!showTimer) return;
    const onDown = (e: PointerEvent) => {
      if (!timerWrapRef.current?.contains(e.target as Node)) closeTimer();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeTimer();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [closeTimer, showTimer]);

  useEffect(() => {
    if (!showNightPrompt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeNightPrompt();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeNightPrompt, showNightPrompt]);

  function prev() {
    skipIllustration(-1);
  }

  function next() {
    skipIllustration(1);
  }

  useEffect(() => {
    const el = audioRef.current;
    if (el) el.muted = !isSfxEnabled();
  }, [audio]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const protectUrls = storyPlaybackProtectUrls(audio, images);
    const idleUrls = storyIdleCacheUrls(images, 0);
    let cancelled = false;
    let idleHandle: number | undefined;
    void navigator.serviceWorker.ready.then((reg) => {
      if (cancelled) return;
      reg.active?.postMessage({ type: "PLAYBACK_ACTIVE", urls: protectUrls });
      if (idleUrls.length === 0) return;
      const startIdle = () => {
        if (cancelled) return;
        reg.active?.postMessage({ type: "CACHE_STORY", urls: idleUrls });
      };
      if (typeof requestIdleCallback === "function") {
        idleHandle = requestIdleCallback(startIdle);
      } else {
        idleHandle = window.setTimeout(startIdle, 1);
      }
    });
    return () => {
      cancelled = true;
      if (idleHandle !== undefined) {
        if (typeof cancelIdleCallback === "function") {
          cancelIdleCallback(idleHandle);
        } else {
          window.clearTimeout(idleHandle);
        }
      }
      const worker = navigator.serviceWorker.controller;
      if (worker) {
        worker.postMessage({ type: "PLAYBACK_INACTIVE", urls: protectUrls });
      } else {
        void navigator.serviceWorker.ready.then((reg) => {
          reg.active?.postMessage({ type: "PLAYBACK_INACTIVE", urls: protectUrls });
        });
      }
    };
  }, [audio, images]);

  const clearStoryContinue = useContinuePlayback({
    slug,
    page,
    total,
    audioRef,
    onRestorePage: setPage,
  });

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    playbackClockRef.current = createPlaybackClock();

    const handleEnded = () => {
      flushStoryActivity();
      if (repeat) {
        el.currentTime = 0;
        setPage(0);
        void el.play().catch(() => setIsPlaying(false));
        return;
      }
      setIsPlaying(false);
      setAudioBusy(false);
      setEnding("finished");
      clearStoryContinue();
    };
    const handlePause = () => {
      flushStoryActivity();
      setIsPlaying(false);
      setAudioBusy(false);
    };
    const handlePlay = () => {
      recordPlayStart(adoptedRef.current?.source ?? (adoptStartedPlayback ? "landing" : "story_page"));
      setIsPlaying(true);
      setEnding(null);
      setPlayBlocked(false);
      setMediaError(null);
      setAudioBusy(el.readyState < HTMLMediaElement.HAVE_FUTURE_DATA);
    };
    const subTimes = hasSubtitles ? subtitles!.map((s) => s.t) : null;
    const handleTimeUpdate = () => {
      const t = el.currentTime;
      if (!pageHiddenRef.current && notePlaybackTime(playbackClockRef.current, t, !el.paused)) {
        flushStoryActivity();
      }
      setCurrentTime(t);
      if (el.duration && Number.isFinite(el.duration)) {
        setDuration(el.duration);
        setProgress((t / el.duration) * 100);
      }
      // 即時字幕軌：獨立於翻頁，永遠跟讀。
      if (subTimes) {
        const si = activeCueIndex(subTimes, t, subTimes.length - 1);
        setSubIndex((prev) => (prev === si ? prev : si));
      }
      // 插圖一律跟音檔時間走；「字幕」鈕只開關文字，不關掉跟讀。
      let target: number | null = null;
      if (hasCueTimes) {
        target = activeCueIndex(captionTimes!, t, total - 1);
      } else if (el.duration && Number.isFinite(el.duration)) {
        const perPage = el.duration / total;
        target = Math.min(total - 1, Math.floor(t / perPage));
      }
      if (target !== null) {
        setPage((prev) => (prev === target ? prev : target));
      }
    };
    const handleCanPlay = () => {
      setIsLoading(false);
      setAudioBusy(false);
      if (el.duration && Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
    };
    const handleLoadStart = () => {
      // 不動 isLoading：preload="none" 的 loadstart 可能比首圖晚到，會把已經出來的圖一直蓋到按播放。
      if (wantsPlayRef.current && !el.paused) setAudioBusy(true);
    };
    const markAudioWaiting = () => {
      if (wantsPlayRef.current && !el.paused) setAudioBusy(true);
    };
    const markAudioStalled = () => {
      if (
        shouldMarkBusyOnStalled({
          wantsPlay: wantsPlayRef.current,
          paused: el.paused,
          readyState: el.readyState,
        })
      ) {
        setAudioBusy(true);
      }
    };
    const handleAudioError = () => {
      setMediaError("audio");
      setAudioBusy(false);
      setIsPlaying(false);
    };

    el.addEventListener("ended", handleEnded);
    el.addEventListener("pause", handlePause);
    el.addEventListener("play", handlePlay);
    el.addEventListener("timeupdate", handleTimeUpdate);
    el.addEventListener("seeked", handleTimeUpdate);
    el.addEventListener("canplay", handleCanPlay);
    el.addEventListener("loadstart", handleLoadStart);
    el.addEventListener("waiting", markAudioWaiting);
    el.addEventListener("stalled", markAudioStalled);
    el.addEventListener("error", handleAudioError);

    return () => {
      flushStoryActivity();
      el.removeEventListener("ended", handleEnded);
      el.removeEventListener("pause", handlePause);
      el.removeEventListener("play", handlePlay);
      el.removeEventListener("timeupdate", handleTimeUpdate);
      el.removeEventListener("seeked", handleTimeUpdate);
      el.removeEventListener("canplay", handleCanPlay);
      el.removeEventListener("loadstart", handleLoadStart);
      el.removeEventListener("waiting", markAudioWaiting);
      el.removeEventListener("stalled", markAudioStalled);
      el.removeEventListener("error", handleAudioError);
    };
  }, [
    adoptStartedPlayback,
    captionTimes,
    clearStoryContinue,
    flushStoryActivity,
    hasCueTimes,
    hasSubtitles,
    recordPlayStart,
    repeat,
    subtitles,
    total,
  ]);

  const bedtime = useBedtimeTimer(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
    // 故事剛好先播完就維持聽完畫面。
    setEnding((current) => current ?? "bedtime");
  });

  function formatTime(sec: number): string {
    const v = Number.isFinite(sec) && sec > 0 ? sec : 0;
    const m = Math.floor(v / 60);
    const s = Math.floor(v % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function skipIllustration(direction: IllustrationSkipDirection) {
    // 結束畫面看不到插圖；方向鍵或鎖屏上下首不能在背後改掉續播點。
    if (hasEnded) return;
    const el = audioRef.current;
    if (!canPage || !el || mediaError === "audio") return;
    const duration = Number.isFinite(el.duration) ? el.duration : 0;
    const times = illustrationStartTimes({
      pageCount: total,
      captionTimes: hasCueTimes ? captionTimes : undefined,
      duration,
    });
    const target = illustrationSkipTarget({
      currentTime: el.currentTime,
      duration,
      pageCount: total,
      captionTimes: hasCueTimes ? captionTimes : undefined,
      direction,
    });
    if (Math.abs(target - el.currentTime) < 0.05) return;
    playSfx("flip");
    el.currentTime = target;
    setCurrentTime(target);
    if (duration > 0) setProgress((target / duration) * 100);
    setPage(illustrationIndexAt(times, target));
  }

  function stop() {
    const el = audioRef.current;
    if (!el) return;
    wantsPlayRef.current = false;
    el.pause();
    el.currentTime = 0;
    setPage(0);
    setIsPlaying(false);
    setAudioBusy(false);
    clearStoryContinue();
  }

  function beginAudiblePlay(el: HTMLAudioElement) {
    wantsPlayRef.current = true;
    applyUserPlayAudible(el, isSfxEnabled(), setSfxEnabled);
    setPlayBlocked(false);
    // 插圖失敗時「重新嘗試」也會走這裡。音檔若已在播且緩衝夠，
    // play() 不會再發 play／canplay，載入提示不能無條件打開。
    setAudioBusy(
      shouldHoldAudioBusyOnPlayRequest({
        paused: el.paused,
        readyState: el.readyState,
      }),
    );
    const result = el.play();
    if (result && typeof result.then === "function") {
      void result.then(
        () => {
          if (
            wantsPlayRef.current &&
            !el.paused &&
            playbackHasFutureData(el.readyState)
          ) {
            setAudioBusy(false);
          }
        },
        (err: unknown) => {
          const name = err instanceof DOMException ? err.name : "";
          // load() 打斷上一次 play() 時會丟 AbortError，不是真的被擋住。
          if (name === "AbortError") return;
          setIsPlaying(false);
          setAudioBusy(false);
          setPlayBlocked(true);
        },
      );
    }
  }

  function retryPlayback() {
    const el = audioRef.current;
    if (!el) return;
    setMediaError(null);
    setPlayBlocked(false);
    setEnding(null);
    setImageFallback(NO_IMAGE_FALLBACK);
    const src = el.getAttribute("src");
    if (el.error && src) {
      el.src = src;
      el.load();
    }
    beginAudiblePlay(el);
  }

  /**
   * 「繼續聽」：從定時停下的地方接著播，睡前不加按鍵音。
   * 定時照原本的長度重開，免得孩子按一下（又開著重複播放）就整晚播下去。
   */
  function resumeAfterBedtime() {
    const el = audioRef.current;
    if (!el) return;
    bedtime.restart();
    focusPlayOnResumeRef.current = true;
    if (mediaError === "audio" || el.error) {
      retryPlayback();
      return;
    }
    setEnding(null);
    beginAudiblePlay(el);
  }

  // 按「繼續聽」後晚安畫面整個移除，焦點會掉到 body：控制列一回來就接到播放／暫停鈕。
  useEffect(() => {
    if (ending !== null || !focusPlayOnResumeRef.current) return;
    focusPlayOnResumeRef.current = false;
    playButtonRef.current?.focus({ preventScroll: true });
  }, [ending]);

  function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    // 晚安畫面上的空白鍵與鎖屏播放鍵，和「繼續聽」同一件事。
    if (ending === "bedtime") {
      resumeAfterBedtime();
      return;
    }
    playSfx("tap");

    if (mediaError === "audio" || el.error) {
      retryPlayback();
      return;
    }

    if (ending === "finished") {
      el.currentTime = 0;
      setPage(0);
    }
    setEnding(null);

    if (el.paused) {
      beginAudiblePlay(el);
    } else {
      el.pause();
    }
  }

  transportRef.current = { togglePlay, skipIllustration };

  // ── Media Session：鎖屏／耳機／車機／通知列 ───────────────────────────
  // 幾個 effect 刻意分開：metadata 只隨故事換（封面等首圖出來才加），handler 只掛一次（透過
  // transportRef 讀最新 transport，避免每次 render 重掛），進度則跟著
  // timeupdate 走。`lib/player/media-session.ts` 已吞掉不支援與越界的例外。
  useEffect(() => {
    const cover = images[0];
    setMediaSessionMetadata({
      title,
      artist: t.artist,
      album: t.album,
      // Safari 一設封面就去抓 JPG（ep-39 是 360KB）；等首圖出來再加，不跟首圖搶頻寬。
      ...(cover && firstImageShown
        ? {
            artwork: [
              { src: cover, sizes: "512x512", type: "image/jpeg" },
              { src: cover, sizes: "1024x1024", type: "image/jpeg" },
            ],
          }
        : {}),
    });
  }, [images, title, t.artist, t.album, firstImageShown]);

  // 換故事或離開才清；不跟上面同一個 effect，補封面時才不會把播放狀態一起清掉。
  useEffect(() => () => clearMediaSession(), [images, title, t.artist, t.album]);

  useEffect(() => {
    // 快進／倒退在本產品是「換插圖」而不是 ±10 秒（見 lib/player/player-skip.ts），
    // 所以綁 previoustrack／nexttrack 而不是 seekbackward／seekforward：
    // 鎖屏上的雙箭頭圖示才會對上實際行為。單圖集不註冊上下首（系統可能改顯示預設的秒數跳轉，無害）。
    return setMediaSessionHandlers({
      play: () => transportRef.current.togglePlay(),
      pause: () => transportRef.current.togglePlay(),
      ...(canPage
        ? {
            previoustrack: () => transportRef.current.skipIllustration(-1),
            nexttrack: () => transportRef.current.skipIllustration(1),
          }
        : {}),
    });
  }, [canPage]);

  useEffect(() => {
    setMediaSessionPlaybackState(isPlaying ? "playing" : "paused");
  }, [isPlaying]);

  useEffect(() => {
    setMediaSessionPositionState({ duration, position: currentTime });
  }, [duration, currentTime]);

  useEffect(() => {
    if (ending !== "finished") return;
    if (completionRecorded.current) return;
    completionRecorded.current = true;
    // 完播口徑見 lib/analytics.ts trackStoryCompleted JSDoc（本機去重＋對外每次完播計一次）
    trackStoryCompleted(slug);
    recordStoryCompletion(slug);
  }, [ending, slug]);

  // 鍵盤：空白鍵播放/暫停，左右方向鍵跳上一張／下一張插圖（與控制列一致）。
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInteractiveKeyboardTarget(e.target)) return;

      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        transportRef.current.togglePlay();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        transportRef.current.skipIllustration(-1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        transportRef.current.skipIllustration(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function replay() {
    const el = audioRef.current;
    if (!el) return;
    completionRecorded.current = false;
    setEnding(null);
    setPage(0);
    setMediaError(null);
    el.currentTime = 0;
    beginAudiblePlay(el);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (!canPage || subtitlesOn || hasEnded) return;
    touchStartX.current = e.changedTouches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (subtitlesOn || hasEnded || touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD) return;
    if (deltaX > 0) prev();
    else next();
  }

  // ---- 字幕對時模式：邊聽邊記下每句起始秒數 ----
  function markCue() {
    const t = audioRef.current?.currentTime ?? 0;
    setCueMarks((m) => [...m, Math.round(t * 10) / 10]);
    setCueCopied(false);
  }

  function undoCue() {
    setCueMarks((m) => m.slice(0, -1));
    setCueCopied(false);
  }

  function resetCue() {
    setCueMarks([]);
    setCueCopied(false);
  }

  async function copyCue() {
    const text = `captionTimes: [${cueMarks.join(", ")}],`;
    try {
      await navigator.clipboard.writeText(text);
      setCueCopied(true);
    } catch {
      // 剪貼簿不可用時靜默：使用者仍可手動從畫面複製。
    }
  }

  const showPlaybackNotice =
    !hasEnded && Boolean(audioBusy || mediaError || imageFailed || playBlocked);

  return (
    <div
      className={`${styles.player} ${theme === NIGHT_THEME ? styles.playerNight : ""}`}
      style={{ ["--ambient" as string]: color }}
      // 桌機橫向用來讓出字幕帶（見 StoryPlayer.module.css「字幕帶」）；字幕關掉時插圖拿回整個舞台。
      data-captions={
        subtitlesOn && !hasEnded && hasCaptionContent && !showPlaybackNotice
          ? captionSize
          : "off"
      }
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <audio ref={setNativeAudioRef} src={audio} preload="none" />
      <div data-protected="image" className={styles.stage}>
        {((isLoading && !imageFailed) || imageFallback.waitingJpg.has(currentImage)) && (
          <div className={styles.skeleton} aria-hidden>
            <Wheel
              size={52}
              color="#fff"
              className={`${styles.spinner} ${decor.spin}`}
            />
          </div>
        )}
        {images.map((src, i) => {
          // 只掛載目前頁與左右相鄰頁，避免多頁故事一次塞入並下載全部插圖。
          // 翻頁多為循序，相鄰預掛載即可保留淡入淡出；遠距跳頁時靠 loading 骨架過渡。
          if (Math.abs(i - page) > 1) return null;
          const visible = i === page && !hasEnded;
          const modern = isStoryPlayRaster(src) && !imageFallback.jpgOnly.has(src);
          return (
            <div
              key={i}
              className={`${styles.imageFrame} ${kenBurnsActive && visible ? styles.imageKenBurns : ""}`}
              style={{ opacity: visible ? 1 : 0 }}
              aria-hidden={!visible}
            >
              <StoryPlayPicture
                src={src}
                modern={modern}
                alt={fill(t.pageAlt, { title, n: i + 1 })}
                loading={i === page ? "eager" : "lazy"}
                fetchPriority={i === page ? "high" : "low"}
                decoding="async"
                onLoad={() => {
                  setImageFallback((prev) => imageLoaded(prev, src));
                  if (i !== page) return;
                  setFirstImageShown(true);
                  setIsLoading(false);
                }}
                onError={() => {
                  setImageFallback((prev) => imageErrored(prev, src, modern));
                  // 這張不會再有 onLoad：不清的話翻到下一頁骨架會一直蓋著。
                  if (!modern && i === page) setIsLoading(false);
                }}
              />
            </div>
          );
        })}
      </div>

      {ending === "bedtime" && (
        <StoryBedtimeScreen title={title} backHref={backHref} onResume={resumeAfterBedtime} />
      )}
      {ending === "finished" && (
        <StoryEndScreen
          slug={slug}
          title={title}
          backHref={backHref}
          nextStorySlug={nextStorySlug}
          nextStoryTitle={nextStoryTitle}
          reflectionPrompt={reflectionPrompt}
          ReflectionComponent={ReflectionPrompt}
          onReplay={replay}
        />
      )}

      {canPage && !subtitlesOn && !hasEnded && (
        <>
          <button
            className={`${styles.tapZone} ${styles.tapLeft}`}
            onClick={prev}
            aria-label={t.previousPage}
            type="button"
          />
          <button
            className={`${styles.tapZone} ${styles.tapRight}`}
            onClick={next}
            aria-label={t.nextPage}
            type="button"
          />
        </>
      )}

      {!hasEnded && (
        <div className={styles.topBar}>
          <Link href={backHref} className={styles.closeBtn} aria-label={t.close}>
            <Icon name="close" size={20} />
          </Link>
          <h1 className={styles.topTitle}>{title}</h1>
          <div className={styles.topBarTools}>
          <div className={styles.timerWrap} ref={timerWrapRef}>
            <button
              type="button"
              className={`${styles.timerBtn} ${bedtime.minutes ? styles.timerBtnOn : ""}`}
              ref={timerButtonRef}
              onClick={() => setShowTimer((v) => !v)}
              aria-label={t.timer}
              aria-expanded={showTimer}
              aria-controls="story-timer-menu"
            >
              <Icon name="timer" size={18} />
              {bedtime.remaining !== null ? (
                <span>{` ${formatTime(bedtime.remaining)}`}</span>
              ) : null}
            </button>
            {showTimer && (
              <div
                id="story-timer-menu"
                className={styles.timerMenu}
                role="menu"
                onKeyDown={handleTimerMenuKeyDown}
              >
                {BEDTIME_OPTIONS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    role="menuitemradio"
                    aria-checked={bedtime.minutes === min}
                    className={`${styles.timerOpt} ${bedtime.minutes === min ? styles.timerOptOn : ""}`}
                    onClick={() => {
                      if (
                        bedtime.minutes === null &&
                        !getNightPromptDismissedFromStore() &&
                        theme === LIGHT_THEME
                      ) {
                        setShowNightPrompt(true);
                      }
                      bedtime.setMinutes(bedtime.minutes === min ? null : min);
                      closeTimer();
                    }}
                  >
                    {fill(t.timerOption, { min })}
                  </button>
                ))}
                {bedtime.minutes !== null && (
                  <button
                    type="button"
                    className={styles.timerOpt}
                    onClick={() => {
                      bedtime.setMinutes(null);
                      closeTimer();
                    }}
                  >
                    {t.timerCancel}
                  </button>
                )}
              </div>
            )}
            {showNightPrompt && (
              <div
                className={styles.nightPrompt}
                role="dialog"
                aria-label={t.nightPromptLabel}
                aria-modal="true"
                ref={nightPromptRef}
                onKeyDown={handleNightPromptKeyDown}
              >
                <p className={styles.nightPromptText}>{t.nightPrompt}</p>
                <div className={styles.nightPromptActions}>
                  <button
                    type="button"
                    className={styles.nightPromptYes}
                    onClick={() => {
                      setMode(NIGHT_THEME);
                      setNightPromptDismissedInStore(true);
                      closeNightPrompt();
                    }}
                  >
                    {t.nightYes}
                  </button>
                  <button
                    type="button"
                    className={styles.nightPromptNo}
                    onClick={() => {
                      setNightPromptDismissedInStore(true);
                      closeNightPrompt();
                    }}
                  >
                    {t.nightNo}
                  </button>
                </div>
              </div>
            )}
          </div>
          <SfxToggle className={styles.sfxBtn} audioRef={audioRef} />
          <button
            type="button"
            className={styles.captionSizeBtn}
            onClick={cycleCaptionSize}
            aria-label={fill(t.captionSize, { size: captionSizeLabel[captionSize] })}
          >
            <Icon name="text-size" size={22} />
          </button>
          <button
            className={subtitlesOn ? styles.subtitlesBtnOn : styles.subtitlesBtn}
            onClick={() => setSubtitlesOn((v) => !v)}
            aria-pressed={subtitlesOn}
            aria-label={subtitlesOn ? t.subtitlesOn : t.subtitlesOff}
            type="button"
          >
            <CaptionsIcon size={22} />
            <span className={styles.subtitlesLabel}>{t.subtitles}</span>
          </button>
          </div>
        </div>
      )}

      {cueMode && !hasEnded && (
        <StoryCuePanel
          color={color}
          cueNow={cueNow}
          cueMarks={cueMarks}
          captionCount={captions?.length ?? total}
          cueCopied={cueCopied}
          onMark={markCue}
          onUndo={undoCue}
          onReset={resetCue}
          onCopy={copyCue}
        />
      )}

      {subtitlesOn && captionStackWindow?.current && !hasEnded && !showPlaybackNotice && (
        <StoryCaptionStack
          window={captionStackWindow}
          size={captionSize}
          cueKey={captionCueKey}
          lang={captionLang}
        />
      )}

      {subtitlesOn && fallbackCaption && !hasEnded && !showPlaybackNotice && (
        <div data-protected="text" className={styles.captionWrap} data-size={captionSize} lang={captionLang}>
          <p className={styles.caption}>{fallbackCaption}</p>
        </div>
      )}

      {!hasEnded && (
        <div className={styles.controls}>
          <div className={styles.controlsInner}>
            {showPlaybackNotice ? (
              <div
                className={styles.playbackStatus}
                role={mediaError || imageFailed || playBlocked ? "alert" : "status"}
              >
                <p className={styles.playbackStatusText}>
                  {mediaError === "audio"
                    ? t.loadError
                    : imageFailed
                      ? t.imageError
                      : playBlocked
                        ? t.blocked
                        : t.loading}
                </p>
                {mediaError || imageFailed || playBlocked ? (
                  <button type="button" className={styles.retryBtn} onClick={retryPlayback}>
                    {t.retry}
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className={styles.seekRow}>
              <span className={styles.time}>{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={progress}
                className={styles.seekBar}
                style={
                  {
                    "--seek": `${progress}%`,
                    "--seek-color": color,
                  } as React.CSSProperties
                }
                aria-label={t.position}
                onChange={(e) => {
                  const el = audioRef.current;
                  if (!el?.duration) return;
                  el.currentTime = (Number(e.target.value) / 100) * el.duration;
                }}
              />
              <span className={styles.time}>{formatTime(duration)}</span>
            </div>

            <div className={styles.transport}>
              <button
                type="button"
                className={`${styles.ctrlBtn} ${repeat ? styles.ctrlBtnOn : ""}`}
                style={repeat ? { color } : undefined}
                onClick={() => setRepeat((v) => !v)}
                aria-pressed={repeat}
                aria-label={t.repeat}
              >
                <RepeatIcon size={34} />
                {repeat && <span className={styles.onDot} style={{ backgroundColor: color }} />}
              </button>
              {/* 單圖集保留五格版位：翻頁鈕的位置留空，「停止」（會歸零）不會貼在播放旁邊，
                  重複播放和停止也和多圖集同一個位置。 */}
              {canPage ? (
                <button
                  type="button"
                  className={styles.ctrlBtn}
                  onClick={() => skipIllustration(-1)}
                  aria-label={t.previousPicture}
                  disabled={mediaError === "audio"}
                >
                  <RewindIcon size={36} />
                </button>
              ) : (
                <span className={styles.ctrlSlot} aria-hidden="true" />
              )}
              <button
                ref={playButtonRef}
                className={styles.playBtn}
                onClick={togglePlay}
                onKeyDown={(e) => {
                  // 在「繼續聽」上按住 Enter，焦點換到這顆後連發的按鍵不能又把故事暫停。
                  if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
                }}
                aria-label={isPlaying ? t.pause : t.play}
                type="button"
              >
                {isPlaying ? (
                  <PauseGlyph size={38} />
                ) : (
                  <PlayGlyph size={38} className={styles.playGlyph} />
                )}
              </button>
              {canPage ? (
                <button
                  type="button"
                  className={styles.ctrlBtn}
                  onClick={() => skipIllustration(1)}
                  aria-label={t.nextPicture}
                  disabled={mediaError === "audio"}
                >
                  <ForwardIcon size={36} />
                </button>
              ) : (
                <span className={styles.ctrlSlot} aria-hidden="true" />
              )}
              <button
                type="button"
                className={styles.ctrlBtn}
                onClick={stop}
                aria-label={t.stop}
                disabled={mediaError === "audio"}
              >
                <StopIcon size={32} />
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
