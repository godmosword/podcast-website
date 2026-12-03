"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameKitAudioBus, type SynthVoice } from "@/lib/gamekit/runtime/audio";
import { useGameKitSettings } from "@/hooks/useGameKitSettings";
import type { GameKitGameId } from "@/lib/gamekit/types";
import {
  SFX_CHANGE_EVENT,
  isSfxEnabled,
  setSfxEnabled,
} from "@/lib/sfx";

export function useGameAudio(gameId?: GameKitGameId) {
  const busRef = useRef<GameKitAudioBus | null>(null);
  const { gameVolume, musicEnabled } = useGameKitSettings();
  const bgmWanted = useRef(false);
  /** 遊戲暫停中：開關聲音時不要在暫停畫面底下把音樂開回來（繼續時 Host 會再 playBgm）。 */
  const bgmPaused = useRef(false);
  const [soundUi, setSoundUi] = useState(true);

  const syncMuted = useCallback(() => {
    const on = isSfxEnabled();
    setSoundUi(on);
    const bus = busRef.current;
    if (bus) {
      bus.setMusicVolume(0.28 * gameVolume);
      bus.setSfxVolume(0.85 * gameVolume);
      // 先記背景音樂，再套音效靜音：音效重新打開時才不會把關掉的配樂播回來。
      bus.setMusicMuted(!musicEnabled);
      bus.setMuted(!on);
    }
    return on;
  }, [gameVolume, musicEnabled]);

  const getBus = useCallback(() => {
    if (!busRef.current) busRef.current = new GameKitAudioBus();
    return busRef.current;
  }, []);

  const ensureAudio = useCallback(() => {
    const bus = getBus();
    bus.ensureContext();
    bus.setMusicVolume(0.28 * gameVolume);
    bus.setSfxVolume(0.85 * gameVolume);
    bus.setMusicMuted(!musicEnabled);
    bus.setMuted(!isSfxEnabled());
  }, [gameVolume, getBus, musicEnabled]);

  const tone = useCallback(
    (
      freq: number,
      dur: number,
      type: OscillatorType = "square",
      vol = 0.05,
    ) => {
      if (!isSfxEnabled()) return;
      getBus().playTone(freq, dur, type, vol);
    },
    [getBus],
  );

  const voices = useCallback(
    (list: readonly SynthVoice[]) => {
      if (!isSfxEnabled()) return;
      getBus().playVoices(list);
    },
    [getBus],
  );

  const bedOutput = useCallback((): { ctx: AudioContext; out: AudioNode } | null => {
    if (!isSfxEnabled()) return null;
    const bus = getBus();
    const ctx = bus.ensureContext();
    const out = bus.musicBus;
    if (!ctx || !out) return null;
    return { ctx, out };
  }, [getBus]);

  const playBgm = useCallback(() => {
    if (!gameId) return;
    bgmWanted.current = true;
    bgmPaused.current = false;
    const bus = getBus();
    bus.setMusicMuted(!musicEnabled);
    if (!isSfxEnabled() || !musicEnabled) return;
    bus.ensureContext();
    bus.setMuted(false);
    bus.playBgm(gameId);
  }, [gameId, getBus, musicEnabled]);

  const stopBgm = useCallback(() => {
    bgmWanted.current = false;
    bgmPaused.current = false;
    getBus().stopBgm();
  }, [getBus]);

  const pauseBgm = useCallback(() => {
    bgmPaused.current = true;
    getBus().pauseBgm();
  }, [getBus]);

  const resumeBgm = useCallback(() => {
    if (!isSfxEnabled() || !musicEnabled || !bgmWanted.current) return;
    bgmPaused.current = false;
    getBus().resumeBgm();
  }, [getBus, musicEnabled]);

  const toggleSound = useCallback(() => {
    const next = !isSfxEnabled();
    setSfxEnabled(next);
    syncMuted();
    if (next && musicEnabled && bgmWanted.current && !bgmPaused.current && gameId) {
      const bus = getBus();
      bus.ensureContext();
      bus.playBgm(gameId);
    }
  }, [gameId, getBus, musicEnabled, syncMuted]);

  useEffect(() => {
    syncMuted();
    const onChange = () => {
      const on = syncMuted();
      if (!on) {
        getBus().pauseBgm();
      } else if (musicEnabled && bgmWanted.current && !bgmPaused.current && gameId) {
        getBus().ensureContext();
        getBus().playBgm(gameId);
      }
    };
    window.addEventListener(SFX_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(SFX_CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [gameId, getBus, musicEnabled, syncMuted]);

  useEffect(
    () => () => {
      busRef.current?.stopBgm();
    },
    [],
  );

  return {
    ensureAudio,
    tone,
    voices,
    bedOutput,
    soundUi,
    toggleSound,
    playBgm,
    stopBgm,
    pauseBgm,
    resumeBgm,
  };
}
