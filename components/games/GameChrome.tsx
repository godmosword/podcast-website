"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useGameKitSettings } from "@/hooks/useGameKitSettings";
import {
  BLOCK_DROP_DIFFICULTIES,
  BLOCK_DROP_SPECIAL_MODES,
} from "@/lib/gamekit/progress/settings";
import { gamePlaysBackgroundMusic } from "@/lib/gamekit/runtime/chiptune-bgm";
import type { GameKitGameId } from "@/lib/gamekit/types";
import Icon from "@/components/ui/Icon";
import styles from "./GameChrome.module.css";
import { OrangeExpressSettings } from "./OrangeExpressSettings";

type ChromeContextValue = {
  openSettings: () => void;
};

const ChromeContext = createContext<ChromeContextValue>({
  openSettings: () => {},
});

function useOpenGameSettings(): () => void {
  return useContext(ChromeContext).openSettings;
}

export type GameChromeProps = {
  children: ReactNode;
  canPause?: boolean;
  paused?: boolean;
  onPause?: () => void;
  onResume?: () => void;
  onRestart?: () => void;
  announce?: string;
  className?: string;
  /** 用來隱藏非本局的設定項（方塊難度／彩虹）。 */
  gameId?: GameKitGameId;
};

export function GameChromeToolbar({
  canPause = false,
  paused = false,
  onPause,
  onResume,
  soundOn = true,
  onToggleSound,
}: {
  canPause?: boolean;
  paused?: boolean;
  onPause?: () => void;
  onResume?: () => void;
  soundOn?: boolean;
  onToggleSound?: () => void;
}) {
  const openSettings = useOpenGameSettings();

  const togglePause = () => {
    if (paused) onResume?.();
    else onPause?.();
  };

  return (
    // 返回動線由 GamePageShell 的抬頭唯一持有（它就在遊戲正上方、恆在首屏內）。
    // 這裡不再放第二顆「回遊樂園」，避免同頁兩個同名連結與多餘 chrome。
    <div className={styles.toolbar} role="group" aria-label="遊戲控制">
      {canPause && (
        <button
          type="button"
          className={styles.toolBtn}
          onClick={togglePause}
          aria-label={paused ? "繼續遊戲" : "暫停遊戲"}
        >
          <Icon name={paused ? "play" : "pause"} size={22} />
        </button>
      )}
      {onToggleSound && (
        <button
          type="button"
          className={styles.toolBtn}
          onClick={onToggleSound}
          aria-label={soundOn ? "關閉音效" : "開啟音效"}
          aria-pressed={soundOn}
        >
          <Icon name={soundOn ? "volume-on" : "volume-off"} size={22} />
        </button>
      )}
      <button
        type="button"
        className={styles.toolBtn}
        onClick={openSettings}
        aria-label="遊戲設定"
        aria-haspopup="dialog"
      >
        <Icon name="settings" size={22} />
      </button>
    </div>
  );
}

/** 會朗讀的遊戲才有「念出來」；說明寫這款自己念的東西。 */
const VOICE_NOTE: Partial<Record<GameKitGameId, string>> = {
  "candy-match": "關卡目標、鼓勵和提示用聲音念出來；關掉後音效照常。",
  "dino-sushi": "訂單、提示和多多的話用聲音念出來；關掉後音效照常。",
  "orange-express": "車內廣播「下一站」和前窗提示用聲音念出來；關掉後音效照常。",
};

function SettingsDialog({
  open,
  onClose,
  gameId,
}: {
  open: boolean;
  onClose: () => void;
  gameId?: GameKitGameId;
}) {
  const {
    kidsMode,
    blockDropDifficulty,
    blockDropSpecialMode,
    gameVolume,
    voiceEnabled,
    musicEnabled,
    motionPreference,
    setKidsMode,
    setBlockDropDifficulty,
    setBlockDropSpecialMode,
    setGameVolume,
    setVoiceEnabled,
    setMusicEnabled,
    setMotionPreference,
  } = useGameKitSettings();
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'button, input, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const showBlockDrop = gameId === "block-drop";
  const voiceNote = gameId ? VOICE_NOTE[gameId] : undefined;

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className={styles.dialogTitle}>
          遊戲設定
        </h2>
        <label className={styles.settingRow}>
          <span>
            <strong>兒童模式</strong>
            <small>較慢節奏、減少失敗壓力（建議 3–7 歲）</small>
          </span>
          <input
            type="checkbox"
            checked={kidsMode}
            onChange={(e) => setKidsMode(e.target.checked)}
            className={styles.checkbox}
          />
        </label>
        {showBlockDrop ? (
        <div className={styles.settingBlock}>
          <div className={styles.settingHeading}>
            <strong>自由堆疊速度</strong>
            <small>只影響自由堆疊：落下速度、鎖定時間與結算加分。</small>
          </div>
          <div className={styles.segmented} role="radiogroup" aria-label="方塊轉轉難度">
            {BLOCK_DROP_DIFFICULTIES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={styles.segmentBtn}
                role="radio"
                aria-checked={blockDropDifficulty === option.id}
                data-active={blockDropDifficulty === option.id}
                onClick={() => setBlockDropDifficulty(option.id)}
                title={option.hint}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        ) : null}
        {gameId && gamePlaysBackgroundMusic(gameId) ? (
          <label className={styles.settingRow}>
            <span>
              <strong>背景音樂</strong>
              <small>關掉後，這款的循環配樂停掉，音效還在。</small>
            </span>
            <input
              type="checkbox"
              checked={musicEnabled}
              onChange={(e) => setMusicEnabled(e.target.checked)}
              className={styles.checkbox}
            />
          </label>
        ) : null}
        <label className={styles.settingRow}>
          <span>
            <strong>遊戲音量</strong>
            <small>{Math.round(gameVolume * 100)}%</small>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={gameVolume}
            onChange={(e) => setGameVolume(Number(e.target.value))}
            aria-label="遊戲音量"
          />
        </label>
        {voiceNote ? (
          <label className={styles.settingRow}>
            <span>
              <strong>念出來</strong>
              <small>{voiceNote}</small>
            </span>
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
              className={styles.checkbox}
            />
          </label>
        ) : null}
        {gameId === "orange-express" ? (
          <OrangeExpressSettings
            kidsMode={kidsMode}
            classes={{
              row: styles.settingRow,
              checkbox: styles.checkbox,
              block: styles.settingBlock,
              heading: styles.settingHeading,
              segmented: styles.segmented,
              segment: styles.segmentBtn,
            }}
          />
        ) : null}
        <div className={styles.settingBlock}>
          <div className={styles.settingHeading}>
            <strong>動態效果</strong>
            <small>可覆寫系統的減少動態偏好。</small>
          </div>
          <div className={styles.segmented} role="radiogroup" aria-label="動態效果">
            {([
              ["system", "跟隨系統"],
              ["on", "減少動態"],
              ["off", "完整動態"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={styles.segmentBtn}
                role="radio"
                aria-checked={motionPreference === id}
                data-active={motionPreference === id}
                onClick={() => setMotionPreference(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {showBlockDrop ? (
        <div className={styles.settingBlock}>
          <div className={styles.settingHeading}>
            <strong>特殊模式</strong>
            <small>彩虹消除會在連續消行時給額外回饋。</small>
          </div>
          <div className={styles.segmented} role="radiogroup" aria-label="方塊轉轉特殊模式">
            {BLOCK_DROP_SPECIAL_MODES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={styles.segmentBtn}
                role="radio"
                aria-checked={blockDropSpecialMode === option.id}
                data-active={blockDropSpecialMode === option.id}
                onClick={() => setBlockDropSpecialMode(option.id)}
                title={option.hint}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        ) : null}
        {showBlockDrop ? (
        <p className={styles.settingNote}>
          鍵盤：方向鍵／WASD 操作 · P 或 Esc 暫停 · 手把 D-pad／搖桿亦可操作（若瀏覽器支援）。
        </p>
        ) : null}
        <button type="button" className={styles.primaryBtn} onClick={onClose}>
          完成
        </button>
      </div>
    </div>
  );
}

/** 遊戲外框：設定對話框、即時播報（Phase 7）。 */
export default function GameChrome({
  children,
  announce,
  className,
  gameId,
}: GameChromeProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  return (
    <ChromeContext.Provider value={{ openSettings: () => setSettingsOpen(true) }}>
      <div
        className={`${styles.wrap}${className ? ` ${className}` : ""}`}
        data-settings-open={settingsOpen ? "" : undefined}
      >
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announce ?? ""}
        </div>
        {children}
        <SettingsDialog
          open={settingsOpen}
          onClose={closeSettings}
          gameId={gameId}
        />
      </div>
    </ChromeContext.Provider>
  );
}
