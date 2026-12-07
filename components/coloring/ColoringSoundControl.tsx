"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useGamePlayChromeSlot } from "@/components/games/GamePlayChromeSlot";
import Icon from "@/components/ui/Icon";
import { COLORING_BGM } from "@/lib/gamekit/runtime/chiptune-bgm";
import { GameKitAudioBus } from "@/lib/gamekit/runtime/audio";
import { isSfxEnabled, setSfxEnabled, SFX_CHANGE_EVENT } from "@/lib/sfx";
import styles from "./ColoringPageShell.module.css";

/**
 * 跟其他遊戲同一顆音效開關（同一份 isSfxEnabled）。
 * 開著時播一支很輕的循環；瀏覽器要等孩子點過畫面才出聲。
 */
export function ColoringSoundControl() {
  const slot = useGamePlayChromeSlot();
  const busRef = useRef<GameKitAudioBus | null>(null);
  const started = useRef(false);
  const [on, setOn] = useState(false);

  const bus = useCallback(() => {
    if (!busRef.current) busRef.current = new GameKitAudioBus();
    return busRef.current;
  }, []);

  const start = useCallback(() => {
    started.current = true;
    const audio = bus();
    audio.ensureContext();
    audio.setMusicVolume(0.22);
    audio.setMuted(false);
    audio.playTheme(COLORING_BGM);
  }, [bus]);

  useEffect(() => {
    setOn(isSfxEnabled());
    const sync = () => {
      const enabled = isSfxEnabled();
      setOn(enabled);
      if (enabled && started.current) start();
      else if (!enabled) bus().setMuted(true);
    };
    window.addEventListener(SFX_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SFX_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
      busRef.current?.stopBgm();
    };
  }, [bus, start]);

  useEffect(() => {
    if (!on) return;
    const kick = () => start();
    window.addEventListener("pointerdown", kick, { once: true });
    return () => window.removeEventListener("pointerdown", kick);
  }, [on, start]);

  if (!slot) return null;

  const toggle = () => {
    const next = !isSfxEnabled();
    setSfxEnabled(next);
    setOn(next);
    if (next) start();
    else bus().setMuted(true);
  };

  return createPortal(
    <button
      type="button"
      className={styles.soundBtn}
      aria-label={on ? "關閉音效" : "開啟音效"}
      aria-pressed={on}
      onClick={toggle}
    >
      <Icon name={on ? "volume-on" : "volume-off"} size={22} />
    </button>,
    slot,
  );
}
