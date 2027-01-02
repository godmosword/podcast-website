"use client";

import { useEffect, useState, type RefObject } from "react";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { PROGRESS_CHANGE_EVENT } from "@/lib/progress-store";
import {
  SFX_CHANGE_EVENT,
  invalidateSfxCache,
  isSfxEnabled,
  playSfx,
  setSfxEnabled,
} from "@/lib/sfx";
import { VolumeOffIcon, VolumeOnIcon } from "../decor/PlayerIcon";

type SfxToggleProps = {
  className?: string;
  audioRef?: RefObject<HTMLAudioElement | null>;
  /** 不顯示 title 泡泡。著色本給不識字的孩子，只留圖示和無障礙名稱。 */
  hideTitle?: boolean;
};

/** 音量切換：旁白 muted + UI 互動短音一鍵控制。 */
export default function SfxToggle({
  className = "",
  audioRef,
  hideTitle = false,
}: SfxToggleProps) {
  const t = useI18n().dict.player;
  const [on, setOn] = useState(true);

  useEffect(() => {
    const enabled = isSfxEnabled();
    setOn(enabled);
    const el = audioRef?.current;
    if (el) el.muted = !enabled;

    const sync = () => {
      invalidateSfxCache();
      const next = isSfxEnabled();
      setOn(next);
      const audio = audioRef?.current;
      if (audio) audio.muted = !next;
    };
    window.addEventListener(SFX_CHANGE_EVENT, sync);
    window.addEventListener(PROGRESS_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SFX_CHANGE_EVENT, sync);
      window.removeEventListener(PROGRESS_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [audioRef]);

  function toggle() {
    const next = !on;
    setSfxEnabled(next);
    setOn(next);
    const el = audioRef?.current;
    if (el) el.muted = !next;
    if (next) playSfx("tap");
  }

  return (
    <button
      type="button"
      className={className}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t.soundTurnOff : t.soundTurnOn}
      title={hideTitle ? undefined : on ? t.soundOn : t.soundOff}
    >
      {on ? <VolumeOnIcon size={24} /> : <VolumeOffIcon size={24} />}
    </button>
  );
}
