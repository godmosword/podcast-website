/** 遊樂園全域設定（Phase 7：兒童模式、可及性偏好）。 */

import {
  PROGRESS_CHANGE_EVENT,
  type BlockDropDifficultyPreference,
  type BlockDropSpecialModePreference,
  type MotionPreference,
  getGameKitSettingsFromStore,
  saveGameKitSettingsToStore,
} from "@/lib/progress-store";

export const GAMEKIT_SETTINGS_EVENT = "cheche:gamekit-settings-changed";

export type GameKitSettings = {
  version: 3;
  /** 預設開啟：較慢節奏、減少 Game Over 壓力 */
  kidsMode: boolean;
  /** 方塊轉轉已下架。欄位留著，舊存檔讀寫仍正規化，不再有設定畫面。 */
  blockDropDifficulty: BlockDropDifficultyPreference;
  blockDropSpecialMode: BlockDropSpecialModePreference;
  gameVolume: number;
  /** 「念出來」：關掉只停朗讀，音效照常。 */
  voiceEnabled: boolean;
  /** 背景音樂：關掉只停循環配樂，音效照常。 */
  musicEnabled: boolean;
  motionPreference: MotionPreference;
};

const DEFAULT_SETTINGS: GameKitSettings = {
  version: 3,
  kidsMode: true,
  blockDropDifficulty: "relaxed",
  blockDropSpecialMode: "classic",
  gameVolume: 1,
  voiceEnabled: true,
  musicEnabled: true,
  motionPreference: "system",
};

export function loadGameKitSettings(): GameKitSettings {
  if (typeof window === "undefined") return { ...DEFAULT_SETTINGS };
  try {
    const stored = getGameKitSettingsFromStore();
    return {
      ...DEFAULT_SETTINGS,
      kidsMode: stored.kidsMode,
      blockDropDifficulty: stored.blockDropDifficulty,
      blockDropSpecialMode: stored.blockDropSpecialMode,
      gameVolume: stored.gameVolume,
      voiceEnabled: stored.voiceEnabled,
      musicEnabled: stored.musicEnabled,
      motionPreference: stored.motionPreference,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveGameKitSettings(settings: GameKitSettings): void {
  if (typeof window === "undefined") return;
  saveGameKitSettingsToStore({
    kidsMode: settings.kidsMode,
    blockDropDifficulty: settings.blockDropDifficulty,
    blockDropSpecialMode: settings.blockDropSpecialMode,
    gameVolume: settings.gameVolume,
    voiceEnabled: settings.voiceEnabled,
    musicEnabled: settings.musicEnabled,
    motionPreference: settings.motionPreference,
  });
  window.dispatchEvent(new CustomEvent(GAMEKIT_SETTINGS_EVENT, { detail: settings }));
  window.dispatchEvent(new CustomEvent(PROGRESS_CHANGE_EVENT));
}
