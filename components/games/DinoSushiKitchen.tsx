"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BaseArt, PlateArt, SHOP_SRC, SushiArt, ToppingArt } from "@/lib/games/dino-sushi/art";
import { customerById } from "@/lib/games/dino-sushi/customers";
import { matchOrder, orderSpeechLine, orderThanksLine } from "@/lib/games/dino-sushi/orders";
import { shortCaption } from "@/lib/games/dino-sushi/reactions";
import { currentOrder } from "@/lib/games/dino-sushi/round";
import { layerKey, MAX_TOPPINGS } from "@/lib/games/dino-sushi/sushi";
import { BASES, baseById, toppingById, type BaseId, type ToppingId } from "@/lib/games/dino-sushi/toppings";
import { DOME_AFTER_PLATES, domeStickerId, orderLead } from "@/lib/games/dino-sushi/variety";
import { RemoveBadge, SwapBadge } from "./DinoSushiBadges";
import { DinoSushiCustomerQueue } from "./DinoSushiCustomerQueue";
import { DinoSushiCustomerSeat, DinoSushiServeLane } from "./DinoSushiCustomerSeat";
import { DinoSushiDuoDuo } from "./DinoSushiDuoDuo";
import { DinoSushiEvictFly, type EvictFly } from "./DinoSushiEvictFly";
import { DinoSushiGuestThanks } from "./DinoSushiGuestThanks";
import { DinoSushiOrderBubble } from "./DinoSushiOrderBubble";
import { TapButton, TapFinger as Finger, type TapPoint } from "./DinoSushiPiece";
import { DinoSushiPlateStack } from "./DinoSushiPlateStack";
import { ShopBelt, ShopWall } from "./DinoSushiShop";
import { DinoSushiTray } from "./DinoSushiTray";
import { useBaseFly } from "./useBaseFly";
import { useRevealTray } from "./useRevealTray";
import type { DinoSushiPlay } from "./useDinoSushiPlay";
import { useDinoSushiSpeech } from "./useDinoSushiSpeech";
import styles from "./DinoSushiKitchen.module.css";

type Props = {
  play: DinoSushiPlay;
  reducedMotion: boolean;
  inputPaused: boolean;
  /** 抬頭的「音效」開關；多多說話也跟著它。 */
  soundOn: boolean;
  /** 設定裡的遊戲音量 0–1。 */
  gameVolume: number;
  /** 設定裡的「念出來」；關掉時泡泡不念、小喇叭收起來。 */
  voiceEnabled: boolean;
  /** 已經拿到的貼紙。圓蓋只從這裡挑，不發新的。 */
  ownedStickers: readonly string[];
};

/**
 * 連點防呆：第三張皿和「給多多吃」位置重疊，連點兩下會送出只有飯的壽司。
 * 只擋「選完飯這段時間內、又點在剛才那張皿上」的那一下；點在別處、用鍵盤、或中間加過料都照常處理。
 */
const PICK_GUARD_MS = 400;

/**
 * 選飯⇄加料切換時，原本有焦點的鈕被拿掉或變成 inert，焦點會掉到 body。
 * 只有焦點原本在廚房裡才接手：選完飯→第一個能加的料；回到選飯→第一張皿。
 */
function useFocusAcrossPhases(choosingBase: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const focusInside = useRef(false);
  const wasChoosing = useRef(choosingBase);

  useLayoutEffect(() => {
    if (wasChoosing.current === choosingBase) return;
    wasChoosing.current = choosingBase;
    const root = rootRef.current;
    if (!root || !focusInside.current) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || active.closest("[inert]") !== null;
    if (!lost) return;
    const target = root.querySelector<HTMLButtonElement>(
      choosingBase ? '[data-role="base-picker"] button:not(:disabled)' : '[data-role="tray"] button:not(:disabled)',
    );
    target?.focus({ preventScroll: true });
  }, [choosingBase]);

  const focusProps = {
    onFocusCapture: () => {
      focusInside.current = true;
    },
    onBlurCapture: (e: React.FocusEvent<HTMLDivElement>) => {
      // 焦點元素被拿掉時不會觸發 blur；只有真的移到廚房外才算離開
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) focusInside.current = false;
    },
  };
  return { rootRef, focusProps };
}

/**
 * 廚房：迴轉壽司店（店長多多＋櫃台的客人＋泡泡＋疊盤）｜砧板（3 料位）＋送出｜托盤。
 * 點餐（2026-11-08 起）：做好的壽司經輸送帶送到客人座位，客人吃；多多在旁邊陪著開心。
 * 自由做：沒有客人，盤子送到多多面前，多多吃。
 */
export function DinoSushiKitchen({
  play,
  reducedMotion,
  inputPaused,
  soundOn,
  gameVolume,
  voiceEnabled,
  ownedStickers,
}: Props) {
  const {
    round,
    phase,
    caption,
    choosingBase,
    shake,
    brushing,
    hint,
    teaching,
    locked,
    actions,
  } = play;
  const { rootRef, focusProps } = useFocusAcrossPhases(choosingBase);
  const picked = useRef<{ at: number; rect: DOMRect } | null>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const flySeq = useRef(0);
  const [flies, setFlies] = useState<EvictFly[]>([]);
  /** 等選飯時點了托盤：該點的皿跳兩下＋光圈。seq 單雙切 a／b 才會重播；最後一張播完就收掉。 */
  const [nudge, setNudge] = useState<{ seq: number; ids: readonly BaseId[] } | null>(null);
  const baseFly = useBaseFly({ rootRef, base: round?.sushi.base ?? null, reducedMotion, inputPaused });
  useRevealTray({ rootRef, choosingBase, eating: round?.pending?.eats === true, reducedMotion, inputPaused });
  /** 用鍵盤拿掉第幾格：料位以料當 key，那顆鈕會消失，焦點接到同一格（或最後一格），料位空了就回托盤。 */
  const refocusSlot = useRef<number | null>(null);
  const toppings = round?.sushi.toppings;
  useLayoutEffect(() => {
    const slot = refocusSlot.current;
    refocusSlot.current = null;
    if (slot === null) return;
    const filled = slotsRef.current?.querySelectorAll<HTMLButtonElement>("button");
    const target =
      filled?.[Math.min(slot, filled.length - 1)] ??
      rootRef.current?.querySelector<HTMLButtonElement>('[data-role="tray"] button:not(:disabled)');
    target?.focus({ preventScroll: true });
  }, [rootRef, toppings]);
  const orderForSpeech = round ? currentOrder(round) : null;
  const variety = round?.variety ?? null;
  const domeOpen = round?.mode === "order" && round.plates.length >= DOME_AFTER_PLATES;
  const thanksLine =
    orderForSpeech && caption?.eats && caption.match?.ok ? orderThanksLine(orderForSpeech) : null;
  const speech = useDinoSushiSpeech({
    orderToken: round && orderForSpeech ? `${round.mode}:${round.seed}:${round.index}` : null,
    orderLine: orderForSpeech ? orderSpeechLine(orderForSpeech, variety ? orderLead(round?.index ?? 0, variety) : "") : null,
    firstOrder: round?.index === 0,
    caption,
    thanksLine,
    inputPaused,
    soundOn,
    volume: gameVolume,
    voiceEnabled,
  });
  if (!round) return null;
  const order = currentOrder(round);
  const bases = round.allowedBases.length > 0 ? BASES.filter((b) => round.allowedBases.includes(b.id)) : [...BASES];
  const eating = round.pending?.eats === true;
  /** 點餐送出後：盤子在帶子上（交接、送過去、客人吃、反應），裝飾盤這時停住淡出。 */
  const delivering = round.mode === "order" && eating && phase !== "idle";
  const guest = order ? customerById(order.customerId) : null;
  const sushi = round.sushi;
  const flash = caption?.mood === "look" ? (caption.match ?? null) : null;
  const disabled = locked || inputPaused;
  /** 點餐只亮訂單要的那張（和提示一致）；自由做三張依序亮，像是「這三個選一個」。 */
  const nudgeBases = () => {
    actions.remindBase();
    const ids = order ? [order.base] : BASES.map((b) => b.id);
    setNudge((n) => ({ seq: (n?.seq ?? 0) + 1, ids }));
  };
  /* 選飯時加料層整層隱藏，裡面不出現亮框和手指 */
  const layerHint = choosingBase ? null : hint;
  const serveHint = layerHint?.kind === "serve";
  const afterPick = (fn: () => void) => (point?: TapPoint) => {
    const last = picked.current;
    picked.current = null;
    const doubleTap =
      last !== null &&
      point !== undefined &&
      performance.now() - last.at < PICK_GUARD_MS &&
      point.x >= last.rect.left &&
      point.x <= last.rect.right &&
      point.y >= last.rect.top &&
      point.y <= last.rect.bottom;
    if (doubleTap) return;
    fn();
  };
  const clearPickGuard = () => {
    picked.current = null;
  };
  /** 滿格再加料：最舊那層還在畫面上時先記住位子，再讓它縮小飛回托盤。 */
  const launchEvict = (id: ToppingId) => {
    const fromEl = slotsRef.current?.querySelector("button");
    const toEl = rootRef.current?.querySelector<HTMLElement>(`[data-role="tray"] [data-topping="${id}"]`);
    if (!fromEl || !toEl) return;
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const key = flySeq.current + 1;
    flySeq.current = key;
    setFlies((list) => [...list, { key, id, from, to }]);
  };
  /* 吃完才出牙刷，不擋嘴；出現時店面道具讓位，牙刷才看得出是下一步 */
  const brushShown =
    ((round.pending?.brush ?? false) || round.brushReady) && !brushing && (phase === "react" || phase === "idle");

  return (
    <div
      ref={rootRef}
      {...focusProps}
      className={styles.kitchen}
      data-reduced={reducedMotion ? "true" : undefined}
      data-paused={inputPaused ? "true" : undefined}
    >
      <section
        className={styles.duoArea}
        aria-label="多多"
        data-mode={round.mode}
        data-brush={brushShown ? "true" : undefined}
      >
        <ShopWall sky={variety?.sky} lantern={variety?.lantern} />
        {/* 點餐才排隊，而且只排還沒輪到的人。正在點或坐著吃的這位不在雨棚下。 */}
        {round.mode === "order" && variety ? (
          <DinoSushiCustomerQueue seats={variety.seats} index={round.index} />
        ) : null}
        <DinoSushiDuoDuo
          mode={round.mode}
          phase={phase}
          caption={caption}
          serving={eating ? sushi : null}
          brushing={brushing}
          brushShown={brushShown}
          disabled={inputPaused}
          onBrush={actions.brush}
        />
        <ShopBelt
          domeOpen={domeOpen}
          stickerId={domeOpen && round ? domeStickerId(round.seed, ownedStickers) : null}
          delivering={delivering}
        />
        {/* 點餐的這位客人整單坐在櫃台；換人時 key 換掉，新客人滑進座位 */}
        {round.mode === "order" && order ? (
          <DinoSushiCustomerSeat
            key={round.index}
            order={order}
            phase={phase}
            mood={eating && phase === "react" ? (caption?.mood ?? null) : null}
            reducedMotion={reducedMotion}
          />
        ) : null}
        {delivering ? <DinoSushiServeLane sushi={sushi} phase={phase} /> : null}
        <DinoSushiPlateStack plates={round.plates} />
        {/* 右上一欄由上往下排：自由做的「多多吃飽了」→ 點餐泡泡 → 多多的字卡，彼此不會疊在一起 */}
        <div className={styles.talk} data-role="talk">
          {round.mode === "free" ? (
            /* 第一盤送出前藏起來但留位子：字卡不會在按鈕出現時被擠下去 */
            <TapButton
              className={styles.fullButton}
              data-waiting={round.plates.length === 0 ? "true" : undefined}
              onTap={actions.finish}
              disabled={disabled}
            >
              <span className={styles.fullArt} aria-hidden>
                <PlateArt />
                <PlateArt />
              </span>
              多多吃飽了
            </TapButton>
          ) : null}
          {/* 吃的時候收起泡泡，字卡接手；下一單泡泡等反應結束才出現 */}
          {order && !eating ? (
            <DinoSushiOrderBubble
              order={order}
              sushi={sushi}
              flash={flash}
              index={round.index}
              total={round.orders.length}
              onReplay={speech.voiceOn ? speech.replay : undefined}
              note={round.variety.chef && round.index === 0 ? "今日推薦" : undefined}
            />
          ) : null}
          {/* 客人吃的時候多多不說話（表情就是回饋），文字交給客人的謝謝 */}
          {caption && !(round.mode === "order" && caption.eats) ? (
            <p className={styles.caption} data-mood={caption.mood} aria-hidden>
              <span className={styles.lineFull}>{caption.line}</span>
              <span className={styles.lineShort}>{shortCaption(caption)}</span>
            </p>
          ) : null}
          {/* 客人頭上同一時間只放一樣：吃的時候是謝謝，下一位入座就收（hook 在 done 清掉，不疊在下一位的臉上） */}
          {play.thanks ? (
            <DinoSushiGuestThanks order={play.thanks.order} line={play.thanks.line} leaving={play.thanks.leaving} />
          ) : null}
        </div>
      </section>

      <section
        className={styles.board}
        aria-label="砧板"
        data-choosing={choosingBase ? "true" : undefined}
      >
        {/* 加料層一直在：砧板高度兩階段一樣，上方店面不會伸縮跳動。選飯時整層 inert＋aria-hidden */}
        <div className={styles.boardLayer} inert={choosingBase} aria-hidden={choosingBase ? true : undefined}>
          <div
            className={styles.boardMain}
            /* a／b 兩個同樣的晃動動畫輪流換名字才會重播；不用 key 重掛，免得壽司和料位的進場動畫一起重跳 */
            data-shake={shake === 0 ? undefined : shake % 2 === 0 ? "a" : "b"}
          >
            <div className={styles.prep}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 原檔備料盤 */}
              <img className={styles.prepPlate} src={SHOP_SRC.prepplate} alt="" draggable={false} decoding="sync" />
              <TapButton
                className={styles.sushiButton}
                data-role="prep-sushi"
                aria-label={
                  sushi.base
                    ? `換飯：現在是${baseById(sushi.base).label}`
                    : "選飯"
                }
                data-hint={layerHint?.kind === "base" ? "true" : undefined}
                disabled={disabled}
                onTap={afterPick(actions.reopenBase)}
              >
                {/* 換一種飯才重掛：落下動畫照舊在選完飯時播一次 */}
                {eating ? null : (
                  <SushiArt
                    key={sushi.base ?? "none"}
                    sushi={sushi}
                    layerClassName={reducedMotion ? undefined : styles.layerPop}
                  />
                )}
                {layerHint?.kind === "base" && sushi.base && !eating ? <SwapBadge /> : null}
                {teaching && layerHint?.kind === "base" ? <Finger /> : null}
              </TapButton>
            </div>
            <div
              ref={slotsRef}
              className={styles.slots}
              role="group"
              aria-label={`料位，最多 ${MAX_TOPPINGS} 個`}
            >
              {Array.from({ length: MAX_TOPPINGS }, (_, i) => {
                const id = eating ? undefined : sushi.toppings[i];
                const removeHint = layerHint?.kind === "remove" && layerHint.slot === i;
                return id ? (
                  <TapButton
                    /* 跟砧板上的料同一種 key：滿了擠掉最舊那層時只有新的那格會彈，留下來的不重掛 */
                    key={layerKey(sushi, i)}
                    className={styles.slot}
                    aria-label={`拿掉${toppingById(id).label}`}
                    data-hint={removeHint ? "true" : undefined}
                    disabled={disabled}
                    onTap={(point) => {
                      clearPickGuard();
                      if (!point) refocusSlot.current = i;
                      actions.remove(i);
                    }}
                  >
                    <ToppingArt id={id} />
                    {removeHint ? <RemoveBadge /> : null}
                    {teaching && removeHint ? <Finger /> : null}
                  </TapButton>
                ) : (
                  <span key={`empty-${i}`} className={styles.slotEmpty} aria-hidden />
                );
              })}
            </div>
          </div>
          <TapButton
            className={styles.serveButton}
            data-hint={serveHint ? "true" : undefined}
            data-muted={order && !matchOrder(sushi, order).ok ? "true" : undefined}
            disabled={disabled || !sushi.base}
            onTap={afterPick(actions.serve)}
          >
            <span className={styles.serveArt} aria-hidden>
              <PlateArt />
              {guest ? (
                <span className={styles.serveTo}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 核准的黏土貼紙，送給誰就放誰 */}
                  <img src={guest.sticker} alt="" draggable={false} decoding="sync" />
                </span>
              ) : null}
            </span>
            {guest ? `送給${guest.name}` : "給多多吃"}
            {teaching && serveHint ? <Finger /> : null}
          </TapButton>
        </div>
        {/* 選飯時只做選飯這一步：三張皿疊在加料層上面 */}
        {choosingBase ? (
          <div
            className={styles.basePicker}
            role="group"
            aria-label="選飯"
            data-role="base-picker"
            data-bases={String(bases.length)}
          >
            {bases.map((b) => {
              const nudgeAt = nudge ? nudge.ids.indexOf(b.id) : -1;
              return (
              <TapButton
                key={b.id}
                className={styles.baseButton}
                aria-label={`選${b.label}`}
                aria-pressed={sushi.base === b.id}
                data-nudge={nudge && nudgeAt >= 0 ? (nudge.seq % 2 ? "a" : "b") : undefined}
                style={nudgeAt >= 0 ? ({ "--nudge-delay": `${nudgeAt * 90}ms` } as CSSProperties) : undefined}
                onAnimationEnd={(e) => {
                  if (nudge && b.id === nudge.ids.at(-1) && /nudge(Ring|Hold)/.test(e.animationName)) setNudge(null);
                }}
                data-hint={
                  hint?.kind === "base" && hint.id === b.id
                    ? "true"
                    : undefined
                }
                disabled={disabled}
                onTap={(point) => {
                  picked.current = point ? { at: performance.now(), rect: point.rect } : null;
                  setNudge(null);
                  actions.pickBase(b.id, baseFly.prepare(b.id, b.label, sushi.toppings.length > 0));
                }}
              >
                <span className={styles.baseArt} aria-hidden>
                  <BaseArt id={b.id} />
                </span>
                <span className={styles.baseLabel} aria-hidden>
                  {b.label}
                </span>
                {teaching && hint?.kind === "base" && hint.id === b.id ? (
                  <Finger />
                ) : null}
              </TapButton>
              );
            })}
          </div>
        ) : null}
      </section>

      <DinoSushiTray
        tray={round.tray}
        theme={variety && variety.showTheme !== false && variety.theme.toppings.length > 0 ? variety.theme.id : undefined}
        themeLabel={variety && variety.showTheme !== false && variety.theme.label ? variety.theme.label : undefined}
        disabled={disabled}
        waitingForBase={choosingBase}
        onWaitTap={nudgeBases}
        hint={hint?.kind === "topping" ? hint.id : null}
        teaching={teaching}
        onAdd={(id) => {
          clearPickGuard();
          if (sushi.toppings.length >= MAX_TOPPINGS) launchEvict(sushi.toppings[0]!);
          actions.add(id);
        }}
      />
      {flies.map((fly) => (
        <DinoSushiEvictFly
          key={fly.key}
          fly={fly}
          onDone={(key) => setFlies((list) => list.filter((item) => item.key !== key))}
        />
      ))}
    </div>
  );
}
