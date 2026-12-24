import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

export type BedtimeTimer = {
  /** 選了幾分鐘；null＝沒開定時。 */
  minutes: number | null;
  /** 剩下幾秒；null＝沒開定時。 */
  remaining: number | null;
  setMinutes: (minutes: number | null) => void;
  /** 用上次到點的那個長度重新計時；還沒到過點就不動。 */
  restart: () => void;
};

/** 睡前定時：到點呼叫一次 `onElapsed` 並自動關掉定時。 */
export function useBedtimeTimer(onElapsed: () => void): BedtimeTimer {
  const [minutes, setMinutes] = useState<number | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const elapsedMinutesRef = useRef<number | null>(null);
  const elapsed = useEffectEvent(onElapsed);

  useEffect(() => {
    if (minutes === null) {
      setRemaining(null);
      return;
    }

    const endsAt = Date.now() + minutes * 60_000;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds > 0) return;
      elapsedMinutesRef.current = minutes;
      setMinutes(null);
      elapsed();
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [minutes]);

  const restart = useCallback(() => {
    if (elapsedMinutesRef.current !== null) setMinutes(elapsedMinutesRef.current);
  }, []);

  return { minutes, remaining, setMinutes, restart };
}
