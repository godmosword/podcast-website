/**
 * GameKit Adapter contract
 *
 * The shipped playground games (and future AI-generated ones) implement this
 * interface so a single GameHost can drive lifecycle, input, progress and UI.
 *
 * Design goals:
 * - Pure game logic stays inside the adapter / instance
 * - Host owns React chrome, audio bus, visibility pause, session reporting
 * - Canvas games expose fixedUpdate + render; DOM games use overlay only
 * - Progress reporting stays on the existing reportGameSession path
 */

import type { ReactNode } from "react";
import type { GameKitGameId, GameAction } from "./types";
import type { GameSessionResult } from "./progress/session";
import type { SynthVoice } from "./runtime/audio";

export type GameStatus = "ready" | "playing" | "paused" | "over" | "won";

export type GameAudioBus = {
  ensureAudio(): void;
  tone(
    freq: number,
    dur: number,
    type?: OscillatorType,
    vol?: number,
  ): void;
  /** 合成音色（噪音、滑音、濾波）；只用 tone 的遊戲不必理會。 */
  voices?(voices: readonly SynthVoice[]): void;
  /**
   * 持續音（引擎、環境）的接點：music 分軌，跟著靜音與遊戲音量。
   * 音效關著或沒有 WebAudio 時回傳 null；只播短音的遊戲不必理會。
   */
  bedOutput?(): { ctx: AudioContext; out: AudioNode } | null;
};

export type GameCreateOptions = {
  kidsMode: boolean;
  reducedMotion: boolean;
  /** Host-injected audio bus (avoid duplicate useGameAudio in overlays). */
  audio?: GameAudioBus;
  /** Called once when a session ends (won / over). Host will also call reportGameSession. */
  onSession?: (result: GameSessionResult) => void;
};

export type OverlayProps = {
  status: GameStatus;
  score: number;
  best: number | null;
  kidsMode: boolean;
  reducedMotion: boolean;
  gameVolume: number;
  soundOn: boolean;
  /** 遊戲設定的「念出來」；只有會朗讀的遊戲用得到。 */
  voiceEnabled: boolean;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenTutorial: () => void;
  /** DOM 遊戲在局內狀態變更後呼叫，Host 重讀 getStatus / getScore。 */
  syncHost: () => void;
};

/**
 * Runtime instance created by an adapter.
 * Owns all mutable game state. Host never mutates it directly.
 */
export interface GameInstance {
  readonly id: GameKitGameId;

  getStatus(): GameStatus;
  getScore(): number;
  /** Level / track index when the game has multiple stages. */
  getLevelIndex?(): number;

  start(levelIndex?: number): void;
  pause(): void;
  resume(): void;
  restart(levelIndex?: number): void;
  dispose(): void;

  /** Unified input. Host maps keyboard / touch / gamepad → GameAction. */
  setAction(action: GameAction, pressed: boolean): void;

  /**
   * Optional fixed-step update for canvas / physics games.
   * Called by Host at FIXED_DT when status === "playing".
   */
  fixedUpdate?(dt: number): void;

  /**
   * Optional canvas render. Host supplies a 2d context sized to the viewport.
   * alpha is the interpolation factor between fixed steps.
   */
  render?(ctx: CanvasRenderingContext2D, alpha: number): void;

  /**
   * Optional React overlay (menus, HUD, result screens, touch pads that are
   * game-specific). Host still owns the global GameChrome toolbar.
   */
  renderOverlay?(props: OverlayProps): ReactNode;

  /** 抬頭是否顯示最佳分（例如繽紛樂園任務冒險隱藏）；未實作視為顯示。 */
  showsScore?(): boolean;

  // 觸控鍵由各遊戲 View 自己做（兒童鍵規格不同）；Host 不再提供共用觸控列。
}

export interface GameAdapter {
  readonly id: GameKitGameId;
  create(options: GameCreateOptions): GameInstance;
}
