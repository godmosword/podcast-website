import { useCallback, useEffect, useRef, type RefObject } from "react";
import { clearContinue, loadContinue, saveContinue } from "@/lib/continue-playback";

/** 播放中多久寫一次進度。暫停、切背景與離開會立即寫，這個間隔只防當機或被系統收掉。 */
export const CONTINUE_SAVE_INTERVAL_MS = 5_000;

type ContinuePlaybackOptions = {
  slug: string;
  page: number;
  total: number;
  audioRef: RefObject<HTMLAudioElement | null>;
  onRestorePage: (page: number) => void;
};

/**
 * 「接著聽」：打開時跳回上次的位置，播放中、暫停、切背景與離開時記下目前秒數。
 *
 * 只在這次真的播過之後才寫，光打開一集不會蓋掉別集的進度。
 * 必須排在「接管已啟播音訊」的 effect 之後，`audioRef` 才會是正在播的那一個。
 *
 * @returns 清掉這一集的進度（聽完、按停止）；下次播放才會重新開始記。
 */
export function useContinuePlayback({
  slug,
  page,
  total,
  audioRef,
  onRestorePage,
}: ContinuePlaybackOptions): () => void {
  const trackingRef = useRef(false);
  const pageRef = useRef(page);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    const saved = loadContinue();
    if (saved?.slug !== slug || saved.page >= total) return;
    onRestorePage(saved.page);
    const el = audioRef.current;
    // 單集頁按播放時就從上次的位置起播，接手時可能已經超過一點；不要倒回去重聽那幾個字。
    if (el && saved.time > 0 && el.currentTime < saved.time) el.currentTime = saved.time;
  }, [audioRef, onRestorePage, slug, total]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    // 從前一頁接手的音訊已經在播，不會再發 play。
    trackingRef.current = !el.paused;
    let savedAt = Date.now();

    const save = () => {
      // 沒有 metadata 時（載入失敗、重新載入）currentTime 會是 0，不能拿來蓋掉進度。
      if (!trackingRef.current || el.readyState < HTMLMediaElement.HAVE_METADATA) return;
      savedAt = Date.now();
      saveContinue({ slug, page: pageRef.current, time: el.currentTime });
    };
    const handlePlay = () => {
      trackingRef.current = true;
      savedAt = Date.now();
    };
    const handleTimeUpdate = () => {
      if (!el.paused && Date.now() - savedAt >= CONTINUE_SAVE_INTERVAL_MS) save();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") save();
    };

    el.addEventListener("play", handlePlay);
    el.addEventListener("pause", save);
    el.addEventListener("timeupdate", handleTimeUpdate);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", save);
    return () => {
      // 站內換頁：元件先卸載，音檔的 pause 事件來不及收到。
      save();
      el.removeEventListener("play", handlePlay);
      el.removeEventListener("pause", save);
      el.removeEventListener("timeupdate", handleTimeUpdate);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", save);
    };
  }, [audioRef, slug]);

  return useCallback(() => {
    trackingRef.current = false;
    if (loadContinue()?.slug === slug) clearContinue();
  }, [slug]);
}
