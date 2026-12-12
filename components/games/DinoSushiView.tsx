"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameAudioBus, OverlayProps } from "@/lib/gamekit/adapter";
import type { DinoSushiInstance } from "@/lib/gamekit/games/dino-sushi/adapter";
import { medalCount, medalFlags } from "@/lib/gamekit/progress/meta";
import {
  dayStarCount,
  flagsForDay,
  isDayCleared,
  isDayPlayable,
  isDayUnlocked,
  nextDayAfter,
  dayOpenedLine,
  suggestedDay,
} from "@/lib/games/dino-sushi/day-progress";
import { DAY_CARDS } from "@/lib/games/dino-sushi/days";
import { duoduoStickerSrc } from "@/lib/games/dino-sushi/duoduo-sticker";
import { waitForPreload } from "@/lib/games/dino-sushi/image-preload";
import { roundMedals, type RoundMedals } from "@/lib/games/dino-sushi/medals";
import { SUSHI_SFX } from "@/lib/games/dino-sushi/sfx";
import type { Mode, RoundState } from "@/lib/games/dino-sushi/round";
import { DinoSushiKitchen } from "./DinoSushiKitchen";
import { DinoSushiResult } from "./DinoSushiResult";
import { DinoSushiStickerBook } from "./DinoSushiStickerBook";
import { DinoSushiTitle, type SushiDayFace } from "./DinoSushiTitle";
import { ROUND_SAVE_ERROR, storedClassicFlags, useDinoSushiDayProgress } from "./useDinoSushiDayProgress";
import { useDinoSushiPreload } from "./useDinoSushiPreload";
import { playVoices, useDinoSushiPlay } from "./useDinoSushiPlay";
import { useDinoSushiStickers } from "./useDinoSushiStickers";
import { bookStickers } from "@/lib/games/dino-sushi/stickers";
import { readRoundSeed, type RoundVariety } from "@/lib/games/dino-sushi/variety";
import { customerById } from "@/lib/games/dino-sushi/customers";
import styles from "./DinoSushiView.module.css";

type Screen = "title" | "kitchen" | "result";

/** 按了開始、還在等素材的那一次。 */
type PendingStart = { readonly token: number; readonly next: Mode; readonly explicitDay?: number };

export type DinoSushiViewProps = OverlayProps & {
  audio?: GameAudioBus;
  instance: DinoSushiInstance;
};

export type DinoSushiOutcome = {
  mode: Mode;
  plates: RoundState["plates"];
  medals: RoundMedals | null;
  seed: number;
  /** 點餐是第幾天；自由做是 0。再做一輪回到同一天。 */
  day: number;
  variety: RoundVariety;
  /** 結算主鈕要前進到第幾天；沒有就是 null（留在再做一輪）。 */
  nextDay: number | null;
  /** 這一輪是第一次通關這一天：要宣布下一天開了。 */
  dayOpened: boolean;
  /** 下一天的朋友，在結算主鈕上；第一次通關時也站到多多旁邊。 */
  nextDayFace: NextDayFace | null;
};

export type NextDayFace = {
  src: string;
  /** 車頭朝左，主鈕上要翻面。 */
  flip: boolean;
  /** 下一天的臉是多多自己：店面裡已經有一隻，不再多畫。 */
  duoduo: boolean;
};

function dayFaceSrc(card: (typeof DAY_CARDS)[number]): string {
  if (card.duoduo) return duoduoStickerSrc(card.duoduo);
  return customerById(card.customerId!).sticker;
}

function faceForDay(day: number | null): NextDayFace | null {
  const card = DAY_CARDS.find((item) => item.day === day);
  return card ? { src: dayFaceSrc(card), flip: card.faceLeft === true, duoduo: Boolean(card.duoduo) } : null;
}

/**
 * 結算主鈕帶著下一天的朋友：第一次見到的朋友，貼紙還沒載過，主鈕的圖會晚一點才出來。
 * 開始第 N 天時先載第 N+1 天的臉（一張小貼紙）。回傳的 Image 要留著，載完前不被回收。
 */
function preloadNextDayFace(day: number): HTMLImageElement | null {
  const face = faceForDay(day + 1);
  if (!face || typeof Image === "undefined") return null;
  const img = new Image();
  img.decoding = "async";
  img.src = face.src;
  return img;
}

export function DinoSushiView({
  reducedMotion,
  status,
  syncHost,
  audio,
  instance,
  soundOn,
  gameVolume,
  voiceEnabled,
}: DinoSushiViewProps) {
  /** 標題封面載完才開始預載廚房素材，不跟封面搶頻寬（看板 3-2）。 */
  const [coverLoaded, setCoverLoaded] = useState(false);
  const preloadRef = useDinoSushiPreload(coverLoaded);
  const onCoverLoad = useCallback(() => setCoverLoaded(true), []);
  const [screen, setScreen] = useState<Screen>("title");
  /** 按了開始、素材還沒好：標題頁顯示準備中，好了（或等滿上限）才進廚房。 */
  const [preparing, setPreparing] = useState(false);
  /**
   * 還在等素材的那次「開始」：編號＋要進哪一種。等的時候再點別天或自由做，換成最後一次點的；
   * 回標題、開貼紙書或卸載就清掉，等完發現編號不同就不進廚房。
   */
  const pendingStartRef = useRef<PendingStart | null>(null);
  const startSeqRef = useRef(0);
  const [mode, setMode] = useState<Mode>("order");
  const { dayFlags, classicFlags, saveFailed, recordDay, noteReport, retry: retryProgress } =
    useDinoSushiDayProgress(instance);
  const [outcome, setOutcome] = useState<DinoSushiOutcome | null>(null);
  const sessionRef = useRef({ mode: "order" as Mode, day: 0, firstClear: false });
  const nextFaceRef = useRef<HTMLImageElement | null>(null);
  const inputPaused = instance.isInputPaused() || status === "paused";

  const onServed = useCallback(() => {
    instance.notifyServed();
  }, [instance]);

  const onDone = useCallback(
    (round: RoundState) => {
      if (round.mode === "order") {
        const medals = roundMedals(round.firstTries);
        const flags = medalFlags(medals.cleared, medals.flawless, medals.collectedAll);
        /* 第 1–3 天只記在壽司屋。第 4 天仍走舊獎牌，已經有的星不會再發。 */
        const days = recordDay(round.day, flags);
        noteReport(round.day >= 1 && round.day <= 3 ? instance.notifyDayCleared(medals) : instance.notifyWon(medals));
        const nextDay = nextDayAfter(round.day, days, storedClassicFlags());
        setOutcome({
          mode: "order",
          plates: round.plates,
          medals,
          seed: round.seed,
          day: round.day,
          variety: round.variety,
          nextDay,
          dayOpened: nextDay !== null && sessionRef.current.firstClear,
          nextDayFace: faceForDay(nextDay),
        });
      } else {
        noteReport(instance.notifyFinished());
        setOutcome({
          mode: "free",
          plates: round.plates,
          medals: null,
          seed: round.seed,
          day: 0,
          variety: round.variety,
          nextDay: null,
          dayOpened: false,
          nextDayFace: null,
        });
      }
      setScreen("result");
      syncHost();
    },
    [instance, noteReport, recordDay, syncHost],
  );

  const play = useDinoSushiPlay({ audio, reducedMotion, inputPaused, onServed, onDone });
  const { actions } = play;
  const voiceOn = soundOn && voiceEnabled && gameVolume > 0;
  const openedDay =
    play.round?.done && sessionRef.current.firstClear ? nextDayAfter(play.round.day, dayFlags, classicFlags) : null;
  const stickers = useDinoSushiStickers(play.round, {
    on: voiceOn,
    volume: gameVolume,
    closing: openedDay !== null ? dayOpenedLine(openedDay) : "",
  });
  const [book, setBook] = useState(false);
  const [queuedSeed, setQueuedSeed] = useState<number | null>(null);
  useEffect(() => {
    setQueuedSeed((current) => current ?? readRoundSeed());
  }, []);
  const unseen = stickers.state.unlocked.filter((id) => !stickers.state.seen.includes(id));
  const nextDay = suggestedDay(dayFlags, classicFlags);
  /* 八天都顯示。舊檔通關解到第 5 天；第 6 天起要前一天通關，鎖住的天仍看得到。 */
  const titleDays: SushiDayFace[] = DAY_CARDS.filter((card) => isDayPlayable(card.day)).map((card) => ({
    day: card.day,
    name: card.name,
    src: dayFaceSrc(card),
    stars: dayStarCount(flagsForDay(card.day, dayFlags, classicFlags)),
    unlocked: isDayUnlocked(card.day, dayFlags, classicFlags),
    current: card.day === nextDay,
  }));

  const enterKitchen = useCallback(
    (next: Mode, explicitDay?: number) => {
      stickers.beginRound();
      setBook(false);
      setMode(next);
      setOutcome(null);
      const seed = queuedSeed ?? readRoundSeed();
      let day = 0;
      let firstClear = false;
      if (next === "order") {
        day = explicitDay ?? suggestedDay(dayFlags, classicFlags);
        firstClear = !isDayCleared(flagsForDay(day, dayFlags, classicFlags));
        actions.start(next, seed, { day, teach: firstClear });
        if (day >= 1) nextFaceRef.current = preloadNextDayFace(day);
      } else {
        actions.start(next, seed, "normal");
      }
      sessionRef.current = { mode: next, day, firstClear };
      setQueuedSeed(readRoundSeed());
      setScreen("kitchen");
      instance.notifyPlaying(next);
      syncHost();
    },
    [actions, classicFlags, dayFlags, instance, queuedSeed, stickers, syncHost],
  );

  /* 等素材時進度或下一輪的 seed 可能變了：等完用最新的進廚房邏輯，不用按下當時的閉包。 */
  const enterKitchenRef = useRef(enterKitchen);
  enterKitchenRef.current = enterKitchen;

  const cancelPendingStart = useCallback(() => {
    if (pendingStartRef.current === null) return;
    pendingStartRef.current = null;
    setPreparing(false);
  }, []);

  /** 開始一輪。聲音要在點擊當下解鎖；素材沒好不進可操作的廚房（看板 3-2）。 */
  const begin = useCallback(
    (next: Mode, explicitDay?: number) => {
      const pending = pendingStartRef.current;
      if (pending) {
        // 等素材時又點了（別天、自由做，或外框再叫一次開始）：以最後一次為準，不重來、不延長、不重播歡迎語。
        pendingStartRef.current = { ...pending, next, explicitDay };
        return;
      }
      audio?.ensureAudio();
      playVoices(audio, SUSHI_SFX.welcome);
      const preload = preloadRef.current;
      if (!preload) {
        enterKitchen(next, explicitDay);
        return;
      }
      preload.start();
      if (preload.isReady()) {
        enterKitchen(next, explicitDay);
        return;
      }
      startSeqRef.current += 1;
      const token = startSeqRef.current;
      pendingStartRef.current = { token, next, explicitDay };
      setPreparing(true);
      void waitForPreload(preload).then(() => {
        // 等的時候回了標題、開了貼紙書或離開頁面：這次開始已作廢。
        const target = pendingStartRef.current;
        if (target?.token !== token) return;
        pendingStartRef.current = null;
        setPreparing(false);
        enterKitchenRef.current(target.next, target.explicitDay);
      });
    },
    [audio, enterKitchen, preloadRef],
  );

  useEffect(
    () => () => {
      pendingStartRef.current = null;
    },
    [],
  );

  const openBook = useCallback(() => {
    // 孩子改去看貼紙書：取消還在等的開始，素材好了也不把他帶進廚房。
    cancelPendingStart();
    setBook(true);
  }, [cancelPendingStart]);

  const goToTitle = useCallback(() => {
    cancelPendingStart();
    actions.leave();
    setBook(false);
    setOutcome(null);
    setScreen("title");
    instance.notifyReady();
    syncHost();
  }, [actions, cancelPendingStart, instance, syncHost]);

  const closeBook = useCallback(() => {
    stickers.markSeen();
    setBook(false);
  }, [stickers]);

  /* 標題鈕若在摺線下面，點下去的捲動會留著，雨棚上的排隊就被黏住的抬頭切掉。進廚房回到頂。 */
  useEffect(() => {
    if (screen !== "kitchen") return;
    window.scrollTo(0, 0);
  }, [screen]);

  /* controller 經 ref 轉呼叫、只在 mount 註冊一次（同消消樂 G-C1：避免 paused 連鎖重註冊把狀態打回 ready）。 */
  const resultNextDay = screen === "result" ? (outcome?.nextDay ?? null) : null;
  const controllerRef = useRef({ begin, goToTitle, mode, resultNextDay });
  controllerRef.current = { begin, goToTitle, mode, resultNextDay };
  const syncHostRef = useRef(syncHost);
  syncHostRef.current = syncHost;

  useEffect(() => {
    instance.registerController({
      startOrder: () => controllerRef.current.begin("order"),
      startFree: () => controllerRef.current.begin("free"),
      restart: () => {
        /* 外框的 Enter 跟結算主鈕走同一天 */
        const { begin: run, mode: current, resultNextDay: next } = controllerRef.current;
        if (next !== null) {
          run("order", next);
          return;
        }
        const playing = sessionRef.current;
        run(current, playing.mode === "order" && playing.day >= 1 ? playing.day : undefined);
      },
      goToTitle: () => controllerRef.current.goToTitle(),
    });
    instance.notifyReady();
    syncHostRef.current();
  }, [instance]);

  const resultShown = screen === "result" && outcome !== null && !book;
  const saveError = saveFailed ? ROUND_SAVE_ERROR : stickers.saveError;
  const saveNotice = saveError ? (
    <p className={styles.saveError} role="alert">
      <span>{saveError}</span>
      <button
        type="button"
        className={styles.saveRetry}
        onClick={() => {
          retryProgress();
          if (stickers.saveError) stickers.retrySave();
        }}
      >
        再存一次
      </button>
    </p>
  ) : null;

  return (
    <div
      className={styles.surface}
      data-screen={screen}
      data-mode={screen === "kitchen" ? mode : undefined}
      data-testid="dino-sushi"
      data-reduced={reducedMotion ? "true" : undefined}
      /* 外框的操作提示只在廚房顯示；標題與結算沒有可操作的砧板 */
      data-play-hints={screen === "kitchen" ? undefined : "off"}
    >
      <div className={styles.stage} inert={book} aria-hidden={book ? true : undefined}>
        {screen === "title" ? (
          <DinoSushiTitle
            days={titleDays}
            stickerCount={stickers.state.unlocked.length}
            stickerTotal={bookStickers(stickers.state.unlocked).length}
            stickerNew={unseen.length > 0}
            onStart={() => begin("order")}
            onPickDay={(day) => begin("order", day)}
            onFree={() => begin("free")}
            onBook={openBook}
            preparing={preparing}
            onCoverLoad={onCoverLoad}
          />
        ) : null}

        {screen !== "title" && play.round ? (
          <DinoSushiKitchen
            play={play}
            reducedMotion={reducedMotion}
            inputPaused={inputPaused}
            soundOn={soundOn}
            gameVolume={gameVolume}
            voiceEnabled={voiceEnabled}
            ownedStickers={stickers.state.unlocked}
          />
        ) : null}

        {resultShown ? (
          <DinoSushiResult
            outcome={outcome}
            notice={saveNotice}
            stars={outcome.medals ? medalCount(medalFlags(outcome.medals.cleared, outcome.medals.flawless, outcome.medals.collectedAll)) : null}
            fresh={stickers.state.fresh}
            gift={stickers.state.gift}
            reducedMotion={reducedMotion}
            onReplay={() => begin(outcome.mode, outcome.day >= 1 ? outcome.day : undefined)}
            onNextDay={() => begin("order", outcome.nextDay ?? undefined)}
            onTitle={goToTitle}
            onBook={openBook}
          />
        ) : null}
      </div>

      {book ? (
        <DinoSushiStickerBook
          unlocked={stickers.state.unlocked}
          seen={stickers.state.seen}
          reducedMotion={reducedMotion}
          onClose={closeBook}
          onSpeak={stickers.speak}
        />
      ) : null}

      {/* 結算蓋住整個卡面，而且是圈住焦點的對話框，提示要放進去才看得到、按得到 */}
      {resultShown ? null : saveNotice}

      {/* 單一常駐 live 區：新訂單、多多的字卡 */}
      <p className={styles.visuallyHidden} aria-live="polite">
        {play.message}
      </p>
    </div>
  );
}
