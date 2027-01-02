"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useGameInput } from "@/hooks/useGameInput";
import { useGameKitSettings } from "@/hooks/useGameKitSettings";
import GameChrome, { GameChromeToolbar } from "@/components/games/GameChrome";
import {
  useExpectsGamePlayChromeSlot,
  useGamePlayChromeSlot,
} from "@/components/games/GamePlayChromeSlot";
import { TutorialOverlay } from "@/lib/gamekit/react/TutorialOverlay";
import { useBestScore } from "@/lib/gamekit/react/useBestScore";
import { useGameAudio } from "@/lib/gamekit/react/useGameAudio";
import { useVisibilityPause } from "@/lib/gamekit/react/useVisibilityPause";
import { GameLoop } from "@/lib/gamekit/runtime/loop";
import { reportGameSession } from "@/lib/gamekit/progress/session";
import type { GameAdapter, GameInstance, GameStatus, OverlayProps } from "@/lib/gamekit/adapter";
import type { GameAction } from "@/lib/gamekit/types";
import { GAMES, type TutorialStep } from "@/data/games";
import { IconStar } from "@/components/games/ClayIcons";
import hostStyles from "./GameHost.module.css";

export type GameHostProps = {
  adapter: GameAdapter;
  /** 遊戲名。頁面標題由 GamePageShell 的 h1 持有；此處僅供 TutorialOverlay 使用。 */
  title?: string;
  /** instance 建立前的畫面。伺服器 HTML 與 hydration 首次 render 都是它，要只靠 props 就畫得出來。 */
  poster?: ReactNode;
  /** Tutorial steps from data/games. */
  tutorial?: readonly TutorialStep[];
  /** Extra class on the outer shell. */
  className?: string;
  /** Optional custom canvas size; otherwise adapter / viewport decides. */
  canvasWidth?: number;
  canvasHeight?: number;
  /** Children rendered below the canvas / overlay (rare). */
  children?: ReactNode;
};

/** 每幀轉交給遊戲「還按著嗎」的動作。 */
const HELD_ACTIONS: readonly GameAction[] = [
  "move-left",
  "move-right",
  "move-up",
  "move-down",
  "dash",
  "action",
];

/**
 * Unified host for every GameAdapter.
 *
 * Responsibilities:
 * - Create / dispose the GameInstance
 * - Wire audio, best-score, visibility pause, keyboard / touch input
 * - Drive fixed-step loop when the instance exposes fixedUpdate
 * - Render GameChrome + optional canvas + instance.renderOverlay
 * - Call reportGameSession exactly once per finished session
 */
export default function GameHost({
  adapter,
  title,
  poster = null,
  tutorial = [],
  className,
  canvasWidth = 360,
  canvasHeight = 640,
  children,
}: GameHostProps) {
  const instanceRef = useRef<GameInstance | null>(null);
  const loopRef = useRef<GameLoop | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const { kidsMode, gameVolume, voiceEnabled, motionPreference } = useGameKitSettings();
  const reduced = useReducedMotion(motionPreference);
  const { best, saveBest } = useBestScore(adapter.id);
  /** G-M6：`hasScore: false` 的遊戲（消消樂）不顯示也不存最佳分，抬頭不再冒出「最佳 ⭐ 500」。 */
  const hasScore = GAMES.find((g) => g.slug === adapter.id)?.hasScore ?? true;
  /** PLAY-IA-7：有 shell slot 就 portal；否則 fallback 畫布上方原列 */
  const chromeSlot = useGamePlayChromeSlot();
  const expectsChromeSlot = useExpectsGamePlayChromeSlot();

  /** 改 instanceRef 不會重畫；poster 換成標題要靠這個 state。 */
  const [instanceReady, setInstanceReady] = useState(false);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [announce, setAnnounce] = useState("");

  const {
    ensureAudio,
    soundUi,
    toggleSound,
    playBgm,
    stopBgm,
    pauseBgm,
    tone,
    voices,
    bedOutput,
  } = useGameAudio(adapter.id);

  /**
   * adapter 只在建立時拿一次 audio；經 ref 轉呼叫最新的函式，
   * 否則家長在設定改了遊戲音量，下一次點擊又會被建立當下的舊音量蓋回去。
   */
  const audioRef = useRef({ ensureAudio, tone, voices, bedOutput });
  audioRef.current = { ensureAudio, tone, voices, bedOutput };

  const syncHost = useCallback(() => {
    const g = instanceRef.current;
    if (!g) return;
    setStatus(g.getStatus());
    setScore(g.getScore());
  }, []);

  // ── create / dispose instance ──────────────────────────────────────────
  useEffect(() => {
    const inst = adapter.create({
      kidsMode,
      reducedMotion: reduced,
      audio: {
        ensureAudio: () => audioRef.current.ensureAudio(),
        tone: (freq, dur, type, vol) => audioRef.current.tone(freq, dur, type, vol),
        voices: (list) => audioRef.current.voices(list),
        bedOutput: () => audioRef.current.bedOutput(),
      },
      onSession: (result) => {
        // 每次 onSession 都寫入（中關／多賽道）；去重由各 adapter 負責。
        if (hasScore && (best == null || result.score > best)) {
          void saveBest(result.score);
        }
        reportGameSession(result);
      },
    });
    instanceRef.current = inst;
    setInstanceReady(true);
    setStatus(inst.getStatus());
    setScore(inst.getScore());

    return () => {
      loopRef.current?.stop();
      loopRef.current = null;
      inst.dispose();
      instanceRef.current = null;
      setInstanceReady(false);
    };
    // Only re-create when adapter identity changes; kidsMode is read at create time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter.id]);

  // ── fixed-step loop (canvas games) ─────────────────────────────────────
  useEffect(() => {
    const inst = instanceRef.current;
    if (!inst?.fixedUpdate) return;

    const loop = new GameLoop();
    loopRef.current = loop;

    const startLoop = () => {
      loop.start({
        fixedUpdate: (dt) => {
          const g = instanceRef.current;
          if (!g || g.getStatus() !== "playing") return;
          g.fixedUpdate?.(dt);
          setScore(g.getScore());
          const next = g.getStatus();
          if (next !== status) setStatus(next);
        },
        render: (alpha) => {
          const g = instanceRef.current;
          const canvas = canvasRef.current;
          if (!g?.render || !canvas) return;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          g.render(ctx, alpha);
        },
      });
    };

    if (status === "playing") startLoop();
    else loop.stop();

    return () => {
      loop.stop();
    };
  }, [status, adapter.id]);

  // ── audio follow status ────────────────────────────────────────────────
  useEffect(() => {
    if (status === "playing") playBgm();
    else if (status === "paused") pauseBgm();
    else stopBgm();
  }, [status, playBgm, pauseBgm, stopBgm]);

  // ── visibility ─────────────────────────────────────────────────────────
  useVisibilityPause({
    onHidden: () => {
      const g = instanceRef.current;
      if (g && g.getStatus() === "playing") {
        g.pause();
        setStatus("paused");
        setAnnounce("遊戲已暫停");
      }
    },
    onVisible: () => {
      // stay paused until player resumes
    },
  });

  // ── unified keyboard / gamepad ─────────────────────────────────────────
  useGameInput(
    (input) => {
      const g = instanceRef.current;
      if (!g) return;
      const s = g.getStatus();

      if (s === "playing") {
        if (input.wasPressed("pause")) {
          g.pause();
          setStatus("paused");
          setAnnounce("遊戲已暫停");
          return;
        }
        HELD_ACTIONS.forEach((a) => g.setAction(a, input.isHeld(a)));
        return;
      }

      // 沒在玩的時候只轉交「放開」：切走分頁會先暫停，遊戲沒收到放開，回來第一下就沒反應。
      HELD_ACTIONS.filter((a) => !input.isHeld(a)).forEach((a) => g.setAction(a, false));
      if (s === "paused" && input.wasPressed("pause")) {
        g.resume();
        setStatus("playing");
        setAnnounce("繼續遊戲");
      } else if (
        (s === "ready" || s === "over" || s === "won") &&
        input.wasPressed("confirm")
      ) {
        ensureAudio();
        g.start();
        setStatus(g.getStatus());
        setScore(g.getScore());
      }
    },
    status === "playing" ||
      status === "paused" ||
      status === "ready" ||
      status === "over" ||
      status === "won",
  );

  // ── host actions ───────────────────────────────────────────────────────
  const handleStart = useCallback(() => {
    const g = instanceRef.current;
    if (!g) return;
    ensureAudio();
    g.start();
    setStatus(g.getStatus());
    setScore(g.getScore());
  }, [ensureAudio]);

  const handlePause = useCallback(() => {
    const g = instanceRef.current;
    if (!g || g.getStatus() !== "playing") return;
    g.pause();
    setStatus("paused");
    setAnnounce("遊戲已暫停");
  }, []);

  const handleResume = useCallback(() => {
    const g = instanceRef.current;
    if (!g || g.getStatus() !== "paused") return;
    g.resume();
    setStatus("playing");
    setAnnounce("繼續遊戲");
  }, []);

  const handleRestart = useCallback(() => {
    const g = instanceRef.current;
    if (!g) return;
    ensureAudio();
    g.restart();
    setStatus(g.getStatus());
    setScore(g.getScore());
  }, [ensureAudio]);

  const overlayProps: OverlayProps = {
    status,
    score,
    best,
    kidsMode,
    reducedMotion: reduced,
    gameVolume,
    soundOn: soundUi,
    voiceEnabled,
    onStart: handleStart,
    onResume: handleResume,
    onRestart: handleRestart,
    onOpenTutorial: () => setShowTutorial(true),
    syncHost,
  };

  const needsCanvas = Boolean(instanceRef.current?.fixedUpdate);

  /*
   * 契約：工具列必須「無條件」渲染。
   * 若把整列包進 `title || best != null` 之類的條件，hasScore: false 的遊戲
   * （例如主打的 candy-match，best 恆為 null）會完全失去這些控制。
   * 只有「最佳分數」可以條件顯示；遊戲名由 GamePageShell 的 h1 持有，此處不重複。
   * PLAY-IA-7：有 chromeSlot 時 portal 進 sticky 抬頭；沒有外框才 fallback 原列。
   * 有外框但掛載點還沒好（伺服器 HTML、hydration 前）先不畫：先畫在遊戲區再移走，封面會往上跳。
   */
  const toolbarRow = (
    <div
      className={
        chromeSlot
          ? `${hostStyles.toolbarRow} ${hostStyles.toolbarRowPortaled}`
          : hostStyles.toolbarRow
      }
    >
      {hasScore && (best ?? 0) > 0 && (instanceRef.current?.showsScore?.() ?? true) ? (
        <span className={hostStyles.bestScore}>
          最佳 <IconStar size={14} /> {best}
        </span>
      ) : null}
      <GameChromeToolbar
        canPause={status === "playing" || status === "paused"}
        paused={status === "paused"}
        onPause={handlePause}
        onResume={handleResume}
        soundOn={soundUi}
        onToggleSound={toggleSound}
      />
    </div>
  );

  return (
    <GameChrome
      canPause={status === "playing" || status === "paused"}
      paused={status === "paused"}
      onPause={handlePause}
      onResume={handleResume}
      onRestart={handleRestart}
      announce={announce}
      className={className}
      gameId={adapter.id}
    >
      <div style={{ position: "relative", width: "100%" }}>
        {chromeSlot ? createPortal(toolbarRow, chromeSlot) : expectsChromeSlot ? null : toolbarRow}

        {needsCanvas && (
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            /* 遊戲畫面需有可及名稱，smoke 亦以此定位畫布。 */
            role="img"
            aria-label="遊戲畫面"
            style={{
              display: "block",
              width: "100%",
              maxWidth: canvasWidth,
              margin: "0 auto",
              borderRadius: 16,
              background: "#fffaf2",
              imageRendering: "pixelated",
            }}
          />
        )}

        {instanceReady ? instanceRef.current?.renderOverlay?.(overlayProps) : poster}

        {showTutorial && tutorial.length > 0 && (
          <TutorialOverlay
            title={title ?? adapter.id}
            steps={tutorial}
            onClose={() => setShowTutorial(false)}
            onStart={status === "ready" ? handleStart : undefined}
          />
        )}

        {children}
      </div>
    </GameChrome>
  );
}
